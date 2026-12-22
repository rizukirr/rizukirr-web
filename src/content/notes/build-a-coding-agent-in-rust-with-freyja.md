---
title: "Build a coding agent in Rust with Freyja"
date: 2026-12-20
tag: [rust, ai, agents, freyja]
summary: "Build a small coding agent in Rust one runnable step at a time, from a ten line program that says hello to one that edits code, runs tests and survives a crash."
draft: false
---

A coding agent looks like magic until you build one. So let's build one, starting with a program of about ten lines that says hello.

<img width="1774" height="887" alt="Cozy Rust Coding Agent Night Study with Freyja" src="/images/notes/build-a-coding-agent-in-rust-with-freyja/banner.png" />

We add one thing at a time, and **every step ends with a program you can run**. By the end it reads your code, edits it, runs your tests, asks you before it changes anything, and picks up its work after a crash.

<img width="960" height="460" alt="The finished agent: your message goes to the model, read calls run at once, edits and commands wait for your approval, results go back to the model, and every step is saved to session.jsonl" src="/images/notes/build-a-coding-agent-in-rust-with-freyja/agent-loop.svg" decoding="async" />

This is where we end up. Don't worry about the parts yet, each one gets its own step.

I'm using [Freyja](https://github.com/rizukirr/Freyja), a Rust library for LLM agents that I wrote because I wanted to learn how agents work. This guide uses Freyja 0.13. The finished code is in [mini-agent](https://github.com/rizukirr/mini-agent) if you want to compare as you go. You should be comfortable reading Rust and async functions. You need Rust 1.88 or later, Linux or macOS, and an API key for a model that can call tools.

## Step 1: say hello

Create the project and add two dependencies:

```bash
cargo new mini-agent
cd mini-agent
cargo add freyja@0.13
cargo add tokio --features macros,rt-multi-thread
```

Replace `src/main.rs` with this:

```rust
use freyja::{Agent, Client, Preset};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let client = Client::from_preset(Preset::Anthropic);
    let agent = Agent::new(client);

    let run = agent.ask("Say hello in one short sentence.").await?;
    println!("{}", run.answer);
    Ok(())
}
```

Run it:

```bash
export ANTHROPIC_API_KEY="your key"
cargo run
```

```text
Hello!
```

That is an agent. It can't do anything yet except talk, but the key works and the model answers.

Other providers work too. I ran everything in this guide on DeepSeek, so your model's words will differ from mine. I shortened the longer output with `...` and `[...]`. For DeepSeek, import `Dialect` instead of `Preset`, and make the client like this in every step:

```rust
let client = Client::new(Dialect::OpenAIChat, "https://api.deepseek.com/v1")
    .api_key(std::env::var("DEEPSEEK_API_KEY")?)
    .label("DeepSeek")
    .default_model("deepseek-chat");
```

To run a model on your own machine with no key, start a [llama.cpp](https://github.com/ggml-org/llama.cpp) server with `llama-server -m your-model.gguf --port 8080` and make the client like this. The model needs to support tool calls from step 3 on:

```rust
let client = Client::new(Dialect::OpenAIChat, "http://localhost:8080/v1")
    .label("llama.cpp")
    .default_model("local");
```

## Step 2: have a conversation

One question and one answer isn't much of an agent. Let's give it instructions, remember what was said, and print the answer while it arrives.

The imports at the top of `src/main.rs` become:

```rust
use freyja::{Agent, AgentEvent, Client, InMemoryStorage, Preset, StreamEvent};
use std::io::Write;
```

Replace `main` and add the rest below it:

```rust
const PROMPT: &str = "You are a friendly coding helper. Keep your answers short.";

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let client = Client::from_preset(Preset::Anthropic);
    let agent = Agent::new(client).system(PROMPT);
    let mut chat = agent.conversation(InMemoryStorage::new());

    while let Some(line) = next_line("\nyou> ") {
        if !line.trim().is_empty() {
            chat.send(line).stream(show).await?;
            println!();
        }
    }
    Ok(())
}

/// The next typed line, or `None` when the input ends.
fn next_line(prompt: &str) -> Option<String> {
    print!("{prompt}");
    let _ = std::io::stdout().flush();
    std::io::stdin().lines().next()?.ok()
}

/// Prints what the agent is doing.
fn show(event: AgentEvent) {
    if let AgentEvent::Model(StreamEvent::TextDelta(text)) = event {
        print!("{text}");
    }
    let _ = std::io::stdout().flush();
}
```

Run `cargo run` again. Tell it something, then ask about it. Press Ctrl+C to quit.

```text
you> I am building a URL shortener in Rust.
Nice! A solid Rust URL shortener usually has these pieces:
...

you> What am I building? One sentence.
You're building a Rust web service that takes long URLs and returns short redirect links.
```

It remembers, because `conversation` sends the earlier messages along each time. Now ask it what is in your project folder. It can't know, because it has no way to look. That is the next step.

## Step 3: let it read your project

A tool is a function the model can ask for. The model never runs anything itself. It asks, our program runs the function, and the result goes back to the model.

Create `src/tools.rs`. The model chooses the paths, so first comes a function that refuses anything outside the project:

```rust
use freyja::tool;
use std::path::{Component, Path, PathBuf};

/// Turns a path from the model into one inside the project folder.
fn inside(path: &str) -> Result<PathBuf, String> {
    let root = std::env::current_dir()
        .and_then(|dir| dir.canonicalize())
        .map_err(|error| error.to_string())?;
    let climbs = Path::new(path)
        .components()
        .any(|part| part == Component::ParentDir);
    let full = root.join(path);
    // The file may not exist yet, so check the closest parent that does.
    let real = full
        .ancestors()
        .find(|part| part.symlink_metadata().is_ok())
        .and_then(|part| part.canonicalize().ok());
    match real {
        Some(real) if !climbs && real.starts_with(&root) => Ok(full),
        _ => Err(format!("{path} is outside the project folder")),
    }
}
```

Below it, add two tools. `#[tool]` turns a function into something the model can call, and its `///` doc comment is the description the model reads to decide when to use it:

```rust
/// Lists a folder of the project. Use "." for the top folder. Folders end with /
#[tool]
pub fn list_files(path: String) -> Result<String, String> {
    let entries = std::fs::read_dir(inside(&path)?).map_err(|error| error.to_string())?;
    let mut names: Vec<String> = entries
        .flatten()
        .map(|entry| {
            let name = entry.file_name().to_string_lossy().into_owned();
            if entry.path().is_dir() {
                name + "/"
            } else {
                name
            }
        })
        .collect();
    names.sort();
    Ok(names.join("\n"))
}

/// Reads a text file of the project
#[tool]
pub fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(inside(&path)?).map_err(|error| error.to_string())
}
```

In `src/main.rs`, add `mod tools;` as the first line, and give the agent both tools where `main` creates it:

```rust
    let agent = Agent::new(client)
        .system(PROMPT)
        .tool(tools::list_files)
        .tool(tools::read_file);
```

Tell it what it is now, by replacing `PROMPT`:

```rust
const PROMPT: &str = "You are a coding agent working in the user's project folder. \
    Look at the files before you answer, and keep your answers short.";
```

Then replace `show`, so you can watch the tools run:

```rust
/// Prints what the agent is doing.
fn show(event: AgentEvent) {
    match event {
        AgentEvent::Model(StreamEvent::TextDelta(text)) => print!("{text}"),
        AgentEvent::ToolStart {
            name, arguments, ..
        } => {
            let short: String = arguments.chars().take(60).collect();
            println!("\n  * {name} {short}");
        }
        AgentEvent::ToolResult { name, output, .. } => {
            println!("  = {name}: {}", output.lines().next().unwrap_or("done"));
        }
        _ => {}
    }
    let _ = std::io::stdout().flush();
}
```

Run it and ask about the project you are standing in, which is the agent itself:

```text
you> Which crates does this project use, and what for? One sentence.

  * list_files {"path": "."}
  = list_files: Cargo.toml

  * read_file {"path": "Cargo.toml"}
  = read_file: [package]

  * list_files {"path": "src"}
  = list_files: main.rs

  * read_file {"path": "src/main.rs"}
  = read_file: mod tools;

  * read_file {"path": "src/tools.rs"}
  = read_file: use freyja::tool;
This project uses `freyja` (0.10) to build the LLM agent, define its tools, and
stream model/tool events from an Anthropic endpoint, and `tokio` [...] to run
`async main` on a multi-threaded runtime.
```

Nobody told it which file to open. It listed the folder, picked a file, read it and answered. That loop of asking for a tool and reading the result is what makes it an agent, and Freyja runs it for you.

## Step 4: let it edit, but ask first

Now it gets to change files, so two things matter: the edit has to land in the right place, and you have to agree to it.

If the model rewrote whole files, it would pay for every line again and could drop some on the way. So it sends the old text and the new text, and the old text must appear exactly once. Add this to `src/tools.rs`:

```rust
/// Replaces `old_text` with `new_text` in a file. `old_text` must appear exactly once, so include enough lines around it. To create a file, pass an empty `old_text`
#[tool]
pub fn edit_file(path: String, old_text: String, new_text: String) -> Result<String, String> {
    let file = inside(&path)?;
    let text = if old_text.is_empty() {
        if file.exists() {
            return Err(format!("{path} already exists, pass the text to replace"));
        }
        if let Some(folder) = file.parent() {
            std::fs::create_dir_all(folder).map_err(|error| error.to_string())?;
        }
        new_text
    } else {
        let text = std::fs::read_to_string(&file).map_err(|error| error.to_string())?;
        match text.matches(&old_text).count() {
            1 => text.replacen(&old_text, &new_text, 1),
            found => {
                return Err(format!(
                    "`old_text` appears {found} times in {path}, it must appear once"
                ));
            }
        }
    };
    std::fs::write(&file, text).map_err(|error| error.to_string())?;
    Ok(format!("saved {path}"))
}
```

Asking first is the job of a guard, which sees every tool call before it runs. When it returns `Decision::Ask`, the run pauses and waits for us. We need one more dependency, to show the edit nicely:

```bash
cargo add serde_json
```

The imports in `src/main.rs` become:

```rust
use freyja::{
    Agent, AgentEvent, Client, Conversation, Decision, Error, InMemoryStorage, Preset, StopReason,
    StreamEvent, ToolCall,
};
use std::collections::HashMap;
use std::io::Write;
```

Replace `main`, and add the five functions below it:

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let client = Client::from_preset(Preset::Anthropic);
    let mut chat = build_agent(client).conversation(InMemoryStorage::new());

    while let Some(line) = next_line("\nyou> ") {
        if !line.trim().is_empty() {
            work(&mut chat, line).await?;
            println!();
        }
    }
    Ok(())
}

fn build_agent(client: Client) -> Agent {
    Agent::new(client)
        .system(PROMPT)
        .tool(tools::list_files)
        .tool(tools::read_file)
        .tool(tools::edit_file)
        .guard(|call, _cx| {
            if needs_approval(call) {
                Decision::Ask
            } else {
                Decision::Allow
            }
        })
}

fn needs_approval(call: &ToolCall) -> bool {
    !matches!(call.name.as_str(), "list_files" | "read_file")
}

/// Sends `message`, and asks you each time the agent pauses.
async fn work(chat: &mut Conversation<InMemoryStorage>, message: String) -> Result<(), Error> {
    let mut run = chat.send(message).stream(show).await?;
    while run.stop == StopReason::Paused {
        let refused = review(chat.pending().await?);
        let decide = |call: &ToolCall| match refused.get(&call.id) {
            Some(reason) => Decision::Deny(reason.clone()),
            None => Decision::Allow,
        };
        run = chat.resume(decide).stream(show).await?;
    }
    Ok(())
}

/// Asks about each call that needs approval, and returns the refused ones with
/// the reason.
fn review(calls: Vec<ToolCall>) -> HashMap<String, String> {
    let mut refused = HashMap::new();
    for call in calls.iter().filter(|call| needs_approval(call)) {
        println!("\n\n{}", describe(call));
        let answer = next_line("y to allow, or say why not> ").unwrap_or_default();
        if answer.trim() != "y" {
            refused.insert(
                call.id.clone(),
                format!("not like this. The user says: {answer}"),
            );
        }
    }
    refused
}

/// What a person needs to see to decide.
fn describe(call: &ToolCall) -> String {
    let arguments: serde_json::Value = serde_json::from_str(&call.arguments).unwrap_or_default();
    let text = |name: &str| arguments[name].as_str().unwrap_or_default();
    let mark = |sign: &str, text: &str| -> String {
        text.lines()
            .map(|line| format!("{sign} {line}\n"))
            .collect()
    };
    let shown = match call.name.as_str() {
        "run_command" => format!("run: {}", text("command")),
        "edit_file" => format!(
            "edit: {}\n{}{}",
            text("path"),
            mark("-", text("old_text")),
            mark("+", text("new_text"))
        ),
        _ => format!("{} {}", call.name, call.arguments),
    };
    // A control character could hide part of a command in the terminal.
    shown.replace(|c: char| c.is_control() && c != '\n' && c != '\t', "?")
}
```

`needs_approval` names the safe tools, so any tool you add later asks by default.

Run it, ask for a file, and say no the first time:

```text
you> Create notes.txt with one short line about this project.
...
edit: notes.txt
+ mini-agent is a small Rust coding agent that reads, edits, and runs commands [...]

y to allow, or say why not> make it NOTES.md
  = edit_file: denied: not like this. The user says: make it NOTES.md

edit: NOTES.md
+ mini-agent is a small Rust coding agent that reads, edits, and runs commands [...]

y to allow, or say why not> y

  * edit_file {"new_text": "mini-agent is a small Rust coding agent that r
  = edit_file: saved NOTES.md
Created `NOTES.md` (you asked for that name instead of notes.txt) with one line: [...]
```

What you type goes back to the model as the reason, so a refusal with a few words is also a correction.

## Step 5: let it run your tests

With one more tool the agent can check its own work. Tokio needs two more features for it:

```bash
cargo add tokio --features process,time
```

The imports in `src/tools.rs` become:

```rust
use freyja::tool;
use std::path::{Component, Path, PathBuf};
use std::process::Stdio;
use std::time::Duration;
```

Add the tool at the end of the file:

```rust
/// Runs a shell command in the project folder and returns its output. Stops after two minutes. Use the other tools to list, read and edit files
#[tool]
pub async fn run_command(command: String) -> Result<String, String> {
    let child = tokio::process::Command::new("sh")
        .args(["-c", &command])
        .stdin(Stdio::null())
        .kill_on_drop(true)
        .output();
    let output = tokio::time::timeout(Duration::from_secs(120), child)
        .await
        .map_err(|_| "stopped after two minutes".to_string())?
        .map_err(|error| error.to_string())?;
    Ok(format!(
        "{}\n{}{}",
        output.status,
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    ))
}
```

Register it in `build_agent` in `src/main.rs`, under `edit_file`:

```rust
        .tool(tools::edit_file)
        .tool(tools::run_command)
```

The guard already asks about it. Now that the agent can change and test code, its instructions should say how. Replace `PROMPT`:

```rust
const PROMPT: &str = "You are a coding agent working in the user's project folder. \
    Look at the code before you change it. Make the smallest change that does the job. \
    After a change, run the project's tests or build to check it. \
    When you are done, say in a few sentences what you changed.";
```

Now give the agent a real bug. Make a second project next to this one:

```bash
cd ..
cargo new --lib slug
cd slug
```

Put this in `src/lib.rs`. The test fails, because the function returns `hello--world-`:

```rust
/// Turns a title into a URL slug.
pub fn slugify(title: &str) -> String {
    title
        .to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::slugify;

    #[test]
    fn joins_words_with_one_dash() {
        assert_eq!(slugify("Hello, World!"), "hello-world");
    }
}
```

Stay in the `slug` folder and start the agent from there:

```bash
cargo run --manifest-path ../mini-agent/Cargo.toml
```

```text
you> The test fails. Fix it.
...
edit: src/lib.rs
-     title
-         .to_lowercase()
-         .chars()
-         .map(|c| if c.is_alphanumeric() { c } else { '-' })
-         .collect()
+     title
+         .to_lowercase()
+         .chars()
+         .map(|c| if c.is_alphanumeric() { c } else { '-' })
+         .collect::<String>()
+         .split('-')
+         .filter(|s| !s.is_empty())
+         .collect::<Vec<_>>()
+         .join("-")

y to allow, or say why not> y
...
run: cargo test 2>&1 | tail -10
y to allow, or say why not> y

  * run_command {"command": "cargo test 2>&1 | tail -10"}
  = run_command: exit status: 0
The failure was in `slugify`: it replaced each non-alphanumeric character with a
dash, so `"Hello, World!"` became `"hello--world-"` [...] The test now passes.
```

It found the bug, fixed it and ran the test to prove it. This is already a coding agent. The last three steps make it one you can rely on.

## Step 6: survive a crash

Right now everything is lost when the program stops. Let's save the session to a file and continue from it.

In `src/main.rs`, change `InMemoryStorage` to `JsonlStorage` in the imports, then replace `main` and `work`:

```rust
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let client = Client::from_preset(Preset::Anthropic);
    std::fs::create_dir_all(".mini-agent")?;
    let storage = JsonlStorage::open(".mini-agent/session.jsonl")?;
    let mut chat = build_agent(client).conversation(storage);

    loop {
        let unfinished = chat.unfinished().await?;
        if unfinished {
            println!("\nThere is unfinished work. Press Enter to continue it.");
        }
        let Some(line) = next_line("\nyou> ") else {
            break;
        };
        let message = match line.trim() {
            "/new" => {
                chat.clear().await?;
                continue;
            }
            "" if unfinished => None,
            "" => continue,
            text => Some(text.to_string()),
        };
        if let Err(error) = work(&mut chat, message).await {
            println!("\n{error}");
        }
        println!();
    }
    Ok(())
}

/// Sends `message`, or continues unfinished work without one, until the agent
/// stops for something other than an approval.
async fn work(
    chat: &mut Conversation<JsonlStorage>,
    mut message: Option<String>,
) -> Result<(), Error> {
    loop {
        let run = match message.take() {
            Some(text) => chat.send(text).stream(show).await?,
            None => {
                let refused = review(chat.pending().await?);
                let decide = |call: &ToolCall| match refused.get(&call.id) {
                    Some(reason) => Decision::Deny(reason.clone()),
                    None => Decision::Allow,
                };
                chat.resume(decide).stream(show).await?
            }
        };
        if run.stop != StopReason::Paused {
            return Ok(());
        }
    }
}
```

Freyja saves each step to the file as it finishes, so there is nothing else to write. `unfinished` says whether the last run was cut off, and Enter continues it. Typing `/new` starts over.

Now break it on purpose. Start it in the `slug` folder with the same command as before, give it a task, and press Ctrl+C when it asks for approval. The program is gone. Start it again and press Enter:

```text
you> Add a one line comment above the test.
...
  * read_file {"path": "src/lib.rs"}
  = read_file: /// Turns a title into a URL slug.

edit: src/lib.rs
-     #[test]
+     // Tests that slugify turns punctuation into single dashes.
+     #[test]

y to allow, or say why not> ^C

$ cargo run --manifest-path ../mini-agent/Cargo.toml

There is unfinished work. Press Enter to continue it.

you>

edit: src/lib.rs
-     #[test]
+     // Tests that slugify turns punctuation into single dashes.
+     #[test]

y to allow, or say why not> y
```

It didn't read the file again. It went straight back to the question it was waiting on.

## Step 7: steer it and stop it

Two things are still annoying. You can't correct the agent while it works, and Ctrl+C kills the whole program instead of stopping the task.

Both need the keyboard and the agent to run side by side. Add two more Tokio features:

```bash
cargo add tokio --features signal,sync
```

The imports in `src/main.rs` become:

```rust
use freyja::{
    Agent, AgentEvent, Cancel, Client, Context, Conversation, Decision, Error, Inbox, JsonlStorage,
    Preset, Run, StopReason, StreamEvent, ToolCall,
};
use std::collections::HashMap;
use std::io::Write;
use tokio::sync::mpsc::{UnboundedReceiver, unbounded_channel};

type Lines = UnboundedReceiver<String>;
```

Reading the keyboard moves to its own thread. Replace `next_line` and add `read_lines`:

```rust
/// Reads the keyboard on its own thread, so typing works while the agent does.
fn read_lines() -> Lines {
    let (sender, receiver) = unbounded_channel();
    std::thread::spawn(move || {
        for line in std::io::stdin().lines().map_while(Result::ok) {
            if sender.send(line).is_err() {
                break;
            }
        }
    });
    receiver
}

/// The next typed line, or `None` on Ctrl+C or when the input ends.
async fn next_line(lines: &mut Lines, prompt: &str) -> Option<String> {
    print!("{prompt}");
    let _ = std::io::stdout().flush();
    tokio::select! {
        line = lines.recv() => line,
        _ = tokio::signal::ctrl_c() => None,
    }
}
```

Add `drive`, which waits for the agent and listens to you at the same time:

```rust
/// Waits for the run. Meanwhile, a typed line goes to the agent and Ctrl+C
/// stops it.
async fn drive(
    run: impl Future<Output = Result<Run, Error>>,
    inbox: &Inbox,
    cancel: &Cancel,
    lines: &mut Lines,
) -> Result<Run, Error> {
    tokio::pin!(run);
    loop {
        tokio::select! {
            result = &mut run => return result,
            _ = tokio::signal::ctrl_c() => cancel.cancel("you pressed Ctrl+C"),
            Some(line) = lines.recv() => inbox.send(line),
        }
    }
}
```

The model reads what is in the inbox before its next step. `cancel` drops the model call in progress. An edit that has started finishes first, and a running command gets the Ctrl+C from your terminal too, so it usually stops.

Replace `work` and `review` to use them:

```rust
/// Sends `message`, or continues unfinished work without one, until the agent
/// stops for something other than an approval.
async fn work(
    chat: &mut Conversation<JsonlStorage>,
    mut message: Option<String>,
    lines: &mut Lines,
) -> Result<(), Error> {
    let inbox = chat.inbox();
    let mut tokens = 0;
    loop {
        let cancel = Cancel::new();
        let mut cx = Context::new();
        cx.insert(cancel.clone());

        let run = match message.take() {
            Some(text) => {
                let run = chat.send(text).context(&cx).stream(show);
                drive(run, &inbox, &cancel, lines).await?
            }
            None => {
                let Some(refused) = review(chat.pending().await?, lines).await else {
                    return Ok(());
                };
                let decide = |call: &ToolCall| match refused.get(&call.id) {
                    Some(reason) => Decision::Deny(reason.clone()),
                    None => Decision::Allow,
                };
                let run = chat.resume(decide).context(&cx).stream(show);
                drive(run, &inbox, &cancel, lines).await?
            }
        };
        tokens += run.usage.total_tokens;
        match run.stop {
            StopReason::Paused => continue,
            StopReason::Answered => print!("\n\n[{tokens} tokens]"),
            other => print!("\n\n[stopped: {other:?}]"),
        }
        return Ok(());
    }
}

/// Asks about each call that needs approval, and returns the refused ones with
/// the reason. `None` means Ctrl+C: nothing runs, and the calls keep waiting.
async fn review(calls: Vec<ToolCall>, lines: &mut Lines) -> Option<HashMap<String, String>> {
    let mut refused = HashMap::new();
    for call in calls.iter().filter(|call| needs_approval(call)) {
        println!("\n\n{}", describe(call));
        let answer = next_line(lines, "y to allow, or say why not> ").await?;
        if answer.trim() != "y" {
            refused.insert(
                call.id.clone(),
                format!("not like this. The user says: {answer}"),
            );
        }
    }
    Some(refused)
}
```

Last, three small changes in `main`. Start the keyboard thread before the loop, read from it, and hand it to `work`:

```rust
    let mut lines = read_lines();
```

```rust
        let Some(line) = next_line(&mut lines, "\nyou> ").await else {
```

```rust
        if let Err(error) = work(&mut chat, message, &mut lines).await {
```

Run it in the `slug` folder. Type a task, then type a second line right away, while it is working:

```text
you> Fix slugify so the test passes.
Also add a test for spaces at both ends.
...
I fixed `slugify` by splitting the mapped output on `-`, dropping empty segments,
then rejoining with a single dash [...] I also added a `trims_spaces_at_both_ends`
test asserting `slugify("  Hello, World!  ") == "hello-world"`. All tests pass.

[8565 tokens]
```

Both lines ended up in the work. Try Ctrl+C too. The first one stops the task, and at the `you>` prompt it quits.

## Step 8: let it work for a long time

A bigger task can take a hundred steps. Every step sends the whole conversation again, so it gets slow and expensive, and at some point it no longer fits. Four settings take care of that.

Add `Retry` and `Summarizer` to the `freyja` imports, and replace `build_agent`:

```rust
fn build_agent(client: Client) -> Agent {
    let rules = std::fs::read_to_string("AGENTS.md").unwrap_or_default();
    let summarizer = Summarizer::new(client.clone());
    let model = Retry::new(client, |wait| tokio::time::sleep(wait));

    Agent::new(model)
        .system(format!("{PROMPT}\n\n{rules}"))
        .tool(tools::list_files)
        .tool(tools::read_file)
        .tool(tools::edit_file)
        .tool(tools::run_command)
        .guard(|call, _cx| {
            if needs_approval(call) {
                Decision::Ask
            } else {
                Decision::Allow
            }
        })
        .max_turns(100)
        .token_budget(1_000_000)
        .tool_output_limit(40_000)
        .old_tool_output_limit(5, 2_000)
        .summarize_at(100_000, summarizer)
}
```

`max_turns` raises the limit of ten model calls per run, and `token_budget` stops a run that goes in circles.

`tool_output_limit` shortens any single output above 40,000 bytes. `old_tool_output_limit` keeps the newest five steps at that size and cuts older outputs to 2,000, because a file it read twenty steps ago rarely needs to be sent in full again.

`summarize_at` replaces the older steps with a summary when a request gets near 100,000 tokens. The session file still holds everything. Only what the model sees gets shorter.

`Retry` tries again when the provider is busy. And if your project has an `AGENTS.md`, its rules now reach the model, which is easy to see. I put the broken `slugify` back for this one. In the `slug` folder:

```bash
echo "Always answer in one short sentence that starts with 'Done:'." > AGENTS.md
cargo run --manifest-path ../mini-agent/Cargo.toml
```

```text
you> What does slugify do?
...
Done: `slugify` (in `src/lib.rs`) lowercases a title and replaces every
non-alphanumeric character with a dash, though the `"Hello, World!"` test
currently fails [...]

[7261 tokens]
```

That is the finished agent. Install it, and you can use it in any project:

```bash
cargo install --path ../mini-agent
mini-agent
```

## What this doesn't protect you from

Asking for approval is not a sandbox. Once you allow a command, it runs as you and can reach anything you can. The path check covers the file tools only, and the two minute limit stops the shell but not always what the shell started. If you want to stop pressing `y`, run the agent in a container first.

Reading doesn't ask. Whatever the model reads goes to your provider, and that includes a `.env` file in the project folder.

The session file holds everything the agent read and did. Add `.mini-agent/` to your `.gitignore`.

If the process dies while a tool is running, nobody knows whether it finished. Resuming asks you about that call again, so look at your files before you allow it.

## Where to take it next

Try adding a `search` tool that calls `grep`, so the model stops reading whole files to find one name. Add it to the safe list in `needs_approval`, and test it with a query that starts with a dash. Remembering "always allow `cargo test`" is another good one, and it only needs a list that `needs_approval` checks.

Very little of this is about AI. The model decides what to do next. The rest is file paths, saved state, limits and a question before anything changes, which is ordinary programming.

The finished agent is at [rizukirr/mini-agent](https://github.com/rizukirr/mini-agent), set up to run on a local llama.cpp server. The library is on [GitHub](https://github.com/rizukirr/Freyja), with [documentation here](https://rizukirr.github.io/freyja-web/docs/).
