---
title: "Bruno alternative: API contract tools for the agentic era"
date: 2026-12-13
tag: ["apic", "bruno", "api", "ai"]
summary: "A free, open source Bruno alternative: let an AI agent write your API contracts from one template, then review and send them in a desktop app."
draft: false
---

Open the API docs of a project that has been around for a while and compare a few endpoints. One wraps its errors in `error`, another returns a bare `message`. One documents the 401 response, the next one forgets it. Nobody decided this. Each endpoint was written by a different person, on a different day, starting from a blank page or from whichever endpoint they happened to copy.

I built [apic](https://github.com/rizukirr/apic) to keep contracts consistent and in the same place as the code. It is a free and open source desktop app and command line tool that stores every API contract as a plain JSON file in your Git repo. Anyone who can clone the repo can read a contract, change it, and review it in a pull request.

That also makes contracts easy for an AI agent to work with, and this post shows how I use the two together: **the agent writes the contract, and I review and send it in the desktop app.**

<img width="1774" height="887" alt="apic banner: API contracts for the agentic era" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/banner.png" />

## How it compares to Bruno

If you use [Bruno](https://github.com/usebruno/bruno), part of this will sound familiar. Bruno is an open source API client that also keeps its files in a folder you can commit to Git, with no cloud sync. I think that is the right idea, and apic shares it.

The difference is the focus. Bruno is built around exploring and testing APIs. apic is built around the contract: what an endpoint accepts, every response it can return, and whether the real server still agrees. Sending a request is there to support that. The template, the checks and the agent skill in this post all follow from that focus.

The other difference is the price. Most of Bruno is free and open source, but it also has [paid versions](https://www.usebruno.com/pricing) with additional features. apic is totally free. There is no paid version, no account and no seat limit, and nothing is held back: the desktop app, the CLI, templates, the Git panel with diffs, conflict resolution and history, live checks, import and export, and the agent skill are all in the same open source release.

Bruno does more as an API client. It supports GraphQL, gRPC, WebSocket, and scripts that run around your requests. apic has none of those, so if you depend on them, stay with Bruno. If what you need is agreement on HTTP and JSON APIs, between people and now between AI agents too, apic is worth a look.

## Open your contracts in the desktop app

A contract describes one endpoint: its method, URL, headers, request body, and the responses it can return. In `apic-gui` it looks like this:

<img width="1898" height="1022" alt="The apic desktop app with a contract open: the contract list on the left, the request URL, headers and body in the middle, and the example response on the right" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/contract-gui.png" loading="lazy" decoding="async" />

The sidebar lists the contracts in your repo, the middle shows the request, and the right side shows an example of each documented response. Most screenshots in this post use the example project from the apic repo.

You will want both the app and the CLI, because the agent works through the CLI. On macOS, Homebrew has both:

```bash
brew install --cask rizukirr/tap/apic-gui
brew install rizukirr/tap/apic
```

For Windows and Linux, the [README](https://github.com/rizukirr/apic#install) lists winget, AUR, Fedora, Flatpak and Cargo.

Start `apic-gui`, choose **New project**, and pick your repo. If you already have a Postman collection or an OpenAPI spec, use **Import** instead and your endpoints become contracts.

## Write your conventions once

Most teams already have API conventions. They live in a wiki page, or in the head of whoever reviews the pull requests. apic lets you put them in a template, and every new contract starts from it.

Open **Templates** in the sidebar and edit the template the same way you edit a contract. Add what every endpoint shares: the base URL, the headers every request carries, and the errors any endpoint can return.

<img width="1898" height="1022" alt="Editing a project template in the apic desktop app, with a required Content-Type header, an optional Authorization header and the shared response body" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/template-gui.png" loading="lazy" decoding="async" />

Saving it writes a JSON file in `.apic/template/`. Here is one for an API where every request needs a token and every error uses the same envelope:

```json
{
  "name": "endpoint-name",
  "method": "GET",
  "url": "$base/v1/resource",
  "headers": [
    { "name": "Accept", "value": "application/json", "required": true },
    { "name": "Authorization", "value": "Bearer $token", "required": true }
  ],
  "responses": [
    {
      "code": 401,
      "description": "Unauthorized",
      "schema": { "error": { "code": "unauthorized", "message": "Token is missing or expired" } }
    },
    {
      "code": 500,
      "description": "Internal Server Error",
      "schema": { "error": { "code": "internal", "message": "Unexpected error" } }
    }
  ]
}
```

From now on, a new request created with the `+` button starts with all of this filled in. So does every contract your AI agent writes, which is what makes the next part work.

## Teach your AI agent to use apic

An agent needs to know two things: your conventions, and how to use the tool. The template covers the first. The second comes from the apic skill, a Markdown file that tells a coding agent how to find, write, preview and check contracts. Run this once in your repo:

```bash
apic skill --install
```

It writes the skill to `.claude/skills/apic/` and `.agents/skills/apic/`, the folders read by Claude Code, Codex, Cursor, Antigravity and pi. Commit them, and everyone on the team gets an agent that knows apic. After that you talk to the agent in plain language.

### Ask it to write a contract

To try it, I wrote a tiny Python server with an endpoint for cancelling an order, and left it undocumented. With the template above in place, I gave Claude Code this prompt:

> Write the API contract for the cancel order endpoint in server/app.py. The dev server is running, so check it against the dev environment too.

This is what it did, without any more help from me:

1. Loaded the apic skill and read the server code.
2. Opened an existing contract to see how the project writes them.
3. Created `orders/cancel-order` from the template, with a realistic example body for each response.
4. Added the 409 for an order that has already shipped and the 422 for a missing reason, because it found both in the code.
5. Validated the contract, previewed the request, and sent it to the dev server to see the 200, 401, 404, 409 and 422 for real.

The whole run took 36 seconds. The report at the end was useful too. It said that it never saw a 500, and that the contract lists one only because the template requires it. It also noticed that my server would likely drop the connection on malformed JSON instead of returning a proper error. That one is on me.

### More prompts to try

I ran these two on the same demo. The first is a good start if you have no template yet:

> Read server/app.py and set up the apic template with the conventions it follows.

It kept the token header and the 401 and 404 errors that both endpoints share, and left out the 409 and 422 because only one endpoint returns them.

> Check all our contracts against the dev environment and tell me which ones no longer match the server. Use order ord_7k2m.

Before this one, I changed the server to return `total` as a string. The agent reported that `get-order` expects the number `149000` and got the string `"149000"`. It did not send the cancel request, since that could cancel a real order, and it told me that contract was still unchecked.

## Review the agent's work

I would not merge a contract only because an agent said it was done. Since the agent edits files in your repo, its work shows up in the desktop app like any other change. Switch the sidebar from **Contracts** to **Changes** and click a file to see its diff:

<img width="1898" height="1022" alt="The Changes view in the apic desktop app, showing a contract's diff with the old URL in red and the new URL in green" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/review-gui.png" loading="lazy" decoding="async" />

This is where I look for what a tool cannot decide: does the description make sense, are the examples realistic, is this the error code we agreed on? If something is off, click the pencil and fix it, or ask the agent to. Then tick the files, write a message, and commit from the same window.

## Git is built into the app, for free

The diff view is one part of the Git panel. It is in the same free app as everything else, and it runs the `git` you already have, so your hooks and credentials keep working.

When you pull or merge and two people changed the same contract, the app lists the conflicted files. Open one and each conflict shows both sides, with **Accept Current**, **Accept Incoming** and **Accept Both** above it:

<img width="1898" height="1022" alt="The merge conflict resolver in the apic desktop app, with the current change in green, the incoming change in blue, and links to accept either side or both" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/conflict-gui.png" loading="lazy" decoding="async" />

The clock button in the top bar opens the history. You can see the commit graph, filter it by text, branch, user, date or path, and click a commit to see what it changed. Right-click a commit to revert it:

<img width="1898" height="1022" alt="The Git history panel in the apic desktop app, with a commit graph, filters for text, branch, user, date and paths, and the changed files of the selected commit" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/history-gui.png" loading="lazy" decoding="async" />

Creating, switching, merging and deleting branches is in the branch menu next to it. Pushing and rebasing stay in your terminal.

## Send it and see the real response

Pick an environment in the top bar and click **Send**. The right side switches from **Examples**, the documented response, to **Live**, the one the server just returned:

<img width="1898" height="1022" alt="The apic desktop app after clicking Send, with a 200 OK live response, its time and its size on the right" src="/images/notes/bruno-alternative-api-contract-tools-for-the-agentic-era/live-gui.png" loading="lazy" decoding="async" />

Switching between the two tabs is a quick way to see whether the contract tells the truth.

Environments are also how you keep secrets away from the agent. Shared values such as the base URL go in `.apic/env/dev.toml`, which is committed. Tokens go in `.apic/env/dev.local.toml`, which is ignored by Git. The skill tells the agent never to read the local file, and apic's preview shows `$token` instead of its value. This is an instruction, not a sandbox, so if your agent supports file permissions, deny it access to `.apic/env/*.local.toml` as well.

## Keep it consistent in CI

Two commands keep the contracts honest after the review is over. `apic validate` compares every contract with the template. Here is what it says about one that somebody wrote by hand:

```text
$ apic validate
FAIL users/get-user.json: missing header `Accept`, missing header `Authorization`, missing response `401`, missing response `500`
ok   orders/get-order.json

1 passed, 1 failed
```

When the team changes a convention, edit the template and run it again. It lists the contracts that are behind, and you can hand that list to the agent. It compares header names, query parameters and response codes, so a wrong URL or body shape still needs a reviewer.

`apic check` compares the contracts with a running server:

```text
$ apic check -f get-order --env dev --var id=ord_7k2m
mismatch  contracts/orders/get-order.json   200 · 4 ms
          $.data.total: expected number, got string

0 passed, 1 mismatched, 0 skipped, 0 failed
```

Both exit with a non-zero code when something is wrong, so they fit in a CI job. When `apic check` runs on the whole project, it only sends `GET`, `HEAD` and `OPTIONS` requests unless you pass `--unsafe`.

## Try it on one endpoint

My suggestion is to start small. Put the two or three rules your team repeats most in code review into the template, install the skill, and ask your agent to document one endpoint. Then open it in the app, read the diff, and click Send.

apic is open source under GPL-3.0. The code is [on GitHub](https://github.com/rizukirr/apic) and the docs are [on the apic website](https://rizukirr.github.io/apic-web/). If something is confusing or missing, please [open an issue](https://github.com/rizukirr/apic/issues).
