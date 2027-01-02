---
title: "What exactly is a terminal?"
date: 2026-11-25
tag: ["terminal", "libterm", "c"]
summary: "Understand terminals, emulators, shells, TTY and PTY devices, standard streams, and raw byte protocols including UTF-8 and ANSI escape sequences, with a runnable C example."
part: 1
draft: false
---

Most developers use a terminal every day to run commands, inspect logs, and edit code. Yet programs like Vim and htop paint full interactive interfaces without opening a traditional graphical window. They do it by sending plain bytes over a protocol that every terminal emulator understands.

While building [libterm](https://github.com/rizukirr/libterm), I kept running into subtle details about how applications talk to terminals. This series walks through those mechanics from the ground up in C, starting with what a terminal actually is and ending with a working renderer built without external libraries.

<img width="1774" height="887" alt="Cozy terminal night study" src="/images/notes/terminal/cozy-terminal-night-study.png" />

## What a terminal is

Historically, a computer terminal was hardware with a keyboard and display connected to a separate computer. The terminal sent keystrokes and rendered output, while the remote computer ran the programs.

On modern Unix-like systems such as Linux and macOS, the kernel exposes a software terminal as a device file. Run `tty` in a terminal window and you will see a path such as `/dev/pts/3`. Reading and writing that interface is how programs interact with you.

Windows follows the same basic output model through a special device name called `CON`, short for console. Running `echo hello > CON` in Command Prompt writes straight back to the window like a file. Input differs on the native Windows Console API, which delivers structured key and resize events instead of raw escape bytes.

## Terminal, emulator, and shell

People often use these three words interchangeably, yet each layer has a distinct job.

| Layer | Role | Examples |
|---|---|---|
| Terminal | Kernel communication interface connecting input and output | `/dev/pts/3`, `/dev/tty1` |
| Terminal emulator | Graphical app that interprets bytes, draws glyphs, and forwards keys | Kitty, Alacritty, Ghostty, GNOME Terminal, Windows Terminal |
| Shell | Command interpreter running inside a terminal | Bash, Zsh, Fish, PowerShell |

When you type `ls`, the emulator turns your keystrokes into bytes and passes them through the terminal device to the shell. The shell parses the command, runs `ls`, and writes text back through the same device so the emulator can draw it on screen.

A terminal emulator does not run shell commands itself, and a terminal does not require a shell at all. An emulator can launch a terminal UI program such as Vim or htop directly. When you write a terminal UI library, you sit in the same slot as the shell: you send text and control sequences to the terminal interface, and the emulator handles fonts, pixels, and windows.

Think of the stack as three layers moving bytes in both directions:

1. The emulator owns the window and turns keystrokes into bytes.
2. The terminal device passes those bytes across the kernel boundary.
3. The shell or TUI application reads the bytes and replies with output bytes.

<img width="960" height="390" alt="How a terminal emulator, terminal interface (/dev/pts/3), and shell or TUI application pass commands and rendered output back and forth." src="/images/notes/terminal/terminal-emulator-shell.svg" loading="lazy" decoding="async" />

## Understanding TTY and PTY

TTY stands for teletypewriter. Early computing used electromechanical keyboards that printed output onto paper instead of glass screens. Unix kept the TTY name as its kernel abstraction for terminal devices.

On Linux, kernel-provided virtual consoles live under `/dev`, such as `/dev/tty1`, `/dev/tty2`, and `/dev/tty3`. Pressing `Ctrl + Alt + F3` on most desktop distributions switches to one of these consoles with no graphical emulator involved.

A graphical terminal window instead uses a pseudoterminal, or PTY. A PTY is a pair of connected virtual endpoints managed by the kernel so two programs can speak through a terminal interface.

| Endpoint | Typical owner | Job |
|---|---|---|
| PTY master | Terminal emulator | Writes user keystrokes and reads bytes to draw on screen |
| PTY slave | Shell or TUI program | Reads user input and writes text and control sequences |

Between those two endpoints sits the kernel's line discipline. It applies terminal settings such as echoing typed characters back to the screen or buffering input until you press Enter.

### Talking directly to a PTY

When you run `tty` inside a graphical terminal, it prints the slave path:

```sh
$ tty
/dev/pts/3
```

Because that slave endpoint behaves like a file, another process with write permission can talk to it directly. Open two terminal windows owned by your user, check `tty` in the first, and write to that path from the second:

```sh
echo "Hello from another terminal!" > /dev/pts/3
```

The message appears straight inside the first window without passing through its shell. Your program never needs to know whether Kitty, Alacritty, or Ghostty sits on the master side.

### Common terminal devices

| Device | Purpose |
|---|---|
| `/dev/tty` | Controlling terminal of the current process |
| `/dev/tty1` | Linux kernel virtual console |
| `/dev/pts/3` | Individual PTY slave device |
| `/dev/ptmx` | Device opened to allocate a new PTY master and slave pair |

<img width="960" height="470" alt="Bidirectional pseudoterminal byte flow across Terminal 1, PTY master, the OS kernel line discipline, PTY slave (/dev/pts/3), and the shell, plus a second terminal writing directly to /dev/pts/3." src="/images/notes/terminal/tty-pty-flow.svg" loading="lazy" decoding="async" />

## Standard streams and file descriptors

Unix represents open files, pipes, sockets, and terminal devices as non-negative integers called file descriptors. By convention, every process starts with three standard ones, exposed in C by `<unistd.h>`.

| Descriptor | Name | Constant | Purpose |
|---:|---|---|---|
| 0 | `stdin` | `STDIN_FILENO` | Receiving input |
| 1 | `stdout` | `STDOUT_FILENO` | Writing normal output |
| 2 | `stderr` | `STDERR_FILENO` | Writing errors and diagnostics |

When you launch a program from a shell, all three typically point to your PTY slave. You can write to `stdout` through `printf()`, which formats and buffers output in the C standard library:

```c
printf("Hello, terminal!\n");
```

You can also write straight to the file descriptor with the POSIX `write()` call, skipping C stdio buffering:

```c
const char message[] = "Hello, terminal!\n";
write(STDOUT_FILENO, message, sizeof(message) - 1);
```

Direct `write()` calls give a renderer full control over which bytes leave the process and when. Reading input works symmetrically with `read()`:

```c
char buffer[128];
ssize_t n = read(STDIN_FILENO, buffer, sizeof(buffer));
if (n > 0) {
    write(STDOUT_FILENO, buffer, (size_t)n);
}
```

By default, `read()` blocks until you press Enter because the kernel line discipline waits for a complete line in canonical mode. Later chapters switch to raw mode so applications can react to every keypress immediately.

Standard streams are not guaranteed to point at a terminal. The shell can redirect `stdout` to a file or wire it to another process through a pipe:

```sh
echo "Hello, world!" > output.txt
echo "Hello, world!" | cat
```

<img width="960" height="490" alt="Standard file descriptors 0 (stdin), 1 (stdout), and 2 (stderr) wired to a terminal (isatty 1), redirected to output.txt (isatty 0), and connected across a kernel pipe between echo and cat." src="/images/notes/terminal/standard-streams.svg" loading="lazy" decoding="async" />

Before emitting terminal control codes, a program should check whether a descriptor actually connects to a terminal. POSIX provides `isatty()` for that check:

```c
if (isatty(STDOUT_FILENO)) {
    /* Safe to emit colors and cursor moves */
}
```

When `stdout` points to a terminal, `isatty(STDOUT_FILENO)` returns `1`. When redirected to `output.txt` or piped into `cat`, it returns `0`, letting you keep logs and pipelines free of raw escape bytes.

## The terminal is a stream of bytes

Bytes crossing a PTY fall into two groups: printable characters and control instructions. Some bytes draw glyphs on the grid, while others tell the terminal to move the cursor or change text attributes.

### ASCII bytes and control characters

ASCII maps 128 values using 7 bits. Every letter, digit, and punctuation mark is a fixed byte value:

| Character | Decimal | Hex | Binary |
|---|---:|---|---|
| `A` | 65 | `0x41` | `01000001` |
| `B` | 66 | `0x42` | `01000010` |
| `a` | 97 | `0x61` | `01100001` |
| `0` | 48 | `0x30` | `00110000` |
| Space | 32 | `0x20` | `00100000` |

Writing `"Hello"` sends the same five bytes whether you pass a string literal or raw hex values:

```c
const char bytes[] = { 0x48, 0x65, 0x6C, 0x6C, 0x6F };
write(STDOUT_FILENO, bytes, sizeof(bytes));
```

Alongside 95 printable characters, ASCII defines 33 control characters originally built for teletypewriters. A handful still drive modern terminal behavior.

| Name | Decimal | Hex | C escape |
|---|---:|---|---|
| Null (NUL) | 0 | `0x00` | `\0` |
| Bell (BEL) | 7 | `0x07` | `\a` |
| Backspace (BS) | 8 | `0x08` | `\b` |
| Horizontal tab (HT) | 9 | `0x09` | `\t` |
| Line feed (LF) | 10 | `0x0A` | `\n` |
| Carriage return (CR) | 13 | `0x0D` | `\r` |
| Escape (ESC) | 27 | `0x1B` | `\x1b` |
| Delete (DEL) | 127 | `0x7F` | `\x7f` |

Carriage return (`\r`) moves the cursor back to column 0 of the current line without advancing down. Writing `"Hello\rWorld"` displays only `World` because the second word overwrites the first.

### UTF-8 preview: bytes vs cells

Modern terminals use UTF-8 to encode Unicode characters in one to four bytes. That introduces a split that matters throughout terminal rendering: byte count, character count, and screen column width are three different numbers.

| Character | Code point | UTF-8 bytes | Byte count | Typical columns |
|---|---|---|---:|---:|
| `A` | `U+0041` | `41` | 1 | 1 |
| `é` | `U+00E9` | `C3 A9` | 2 | 1 |
| `中` | `U+4E2D` | `E4 B8 AD` | 3 | 2 |
| `🚀` | `U+1F680` | `F0 9F 9A 80` | 4 | 2 |

In UTF-8, `strlen("🚀")` returns `4`, even though the glyph takes one emoji and two screen columns. Relying on byte length to track where the cursor sits breaks alignment as soon as non-ASCII text appears. Later chapters unpack UTF-8 decoding and column widths in full.

### The escape byte

Control character `ESC` (`0x1B`, written `\x1b` in C) goes further than single-byte controls. It opens multi-byte ANSI escape sequences that set colors, clear regions, and position the cursor:

```c
const char colored[] = "\x1b[31mHello\x1b[0m\n";
write(STDOUT_FILENO, colored, sizeof(colored) - 1);
```

Here `\x1b[31m` switches foreground text to red, `Hello` prints normally, and `\x1b[0m` resets attributes back to default. The terminal emulator parses those bytes and renders the color for you.

<img width="960" height="540" alt="Three ways a terminal interprets raw bytes: ASCII text with carriage return overwriting Hello with World, UTF-8 byte counts compared to screen cell widths for A, CJK, and rocket emoji, and ANSI escape bytes turning Hello red." src="/images/notes/terminal/byte-stream-and-escape.svg" loading="lazy" decoding="async" />

## Putting it together in C

The program below writes a `\r` overwrite straight through `write()`, checks `isatty(STDOUT_FILENO)` before sending ANSI color and cursor-forward bytes, and prints the UTF-8 byte count of `🚀`.

Save it as `ch0_demo.c`:

```c
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static int write_text(const char *text) {
    size_t remaining = strlen(text);
    while (remaining > 0) {
        ssize_t written = write(STDOUT_FILENO, text, remaining);
        if (written < 0) {
            return -1;
        }
        text += written;
        remaining -= (size_t)written;
    }
    return 0;
}

int main(void) {
    const char *rocket = "🚀";
    int is_tty = isatty(STDOUT_FILENO);

    if (write_text("Hello\rWorld\n") < 0) {
        return 1;
    }

    if (is_tty) {
        if (write_text("\x1b[31mRed\x1b[0m\x1b[4C\x1b[32mMoved right\x1b[0m\n") < 0) {
            return 1;
        }
    } else {
        if (write_text("Red    Moved right\n") < 0) {
            return 1;
        }
    }

    printf("isatty(1) = %d\n", is_tty);
    printf("rocket = %s (%zu bytes in UTF-8)\n", rocket, strlen(rocket));
    return 0;
}
```

Compile and run it in your terminal, then pipe it through `cat` to see `isatty(STDOUT_FILENO)` flip:

```sh
cc -std=c11 -Wall -Wextra -o ch0_demo ch0_demo.c
./ch0_demo
./ch0_demo | cat
```

In a terminal, `World` replaces `Hello`, `Red` appears in red, `\x1b[4C` shifts the cursor right four columns, `Moved right` appears in green, and `isatty(1) = 1` prints above `rocket = 🚀 (4 bytes in UTF-8)`:

```text
World
Red    Moved right
isatty(1) = 1
rocket = 🚀 (4 bytes in UTF-8)
```

When piped through `cat`, the program skips every ANSI escape sequence and prints `isatty(1) = 0`. Even on a pipe, `\r` remains a plain ASCII control byte inside the output stream, so a terminal displaying `cat`'s output still overwrites `Hello` with `World`.

In the next part, [Escape sequences](/blog/terminal/02-escape-sequences/), we look closely at how those control bytes and ANSI sequences move the cursor and paint the screen.

## Further reading

- [The TTY demystified](https://www.linusakesson.net/programming/tty/): walkthrough of Unix TTYs, PTYs, and the line discipline
- [Linux `pty(7)` manual page](https://man7.org/linux/man-pages/man7/pty.7.html): how pseudoterminal master and slave devices behave
- [POSIX `isatty(3)`](https://pubs.opengroup.org/onlinepubs/9699919799/functions/isatty.html): standard interface for testing whether a descriptor refers to a terminal
- [RFC 3629: UTF-8, a transformation format of ISO 10646](https://datatracker.ietf.org/doc/html/rfc3629): specification for one-to-four-byte UTF-8 encoding
- [Computer terminal on Wikipedia](https://en.wikipedia.org/wiki/Computer_terminal): hardware history behind modern terminal emulators
