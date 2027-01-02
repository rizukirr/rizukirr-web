---
title: "Escape sequences"
date: 2026-12-08
tag: ["terminal", "libterm", "c"]
summary: "How terminals parse one byte stream, build CSI cursor moves, track a paint cache and an SGR color cache, and render a frame in fewer bytes."
part: 2
draft: false
---

In [What exactly is a terminal?](/blog/terminal/01-what-exactly-is-a-terminal/), applications talked to a terminal emulator by writing bytes through a pseudoterminal, and `0x1B` introduced instructions inside that stream. This chapter walks through the full escape sequence model from raw bytes to a working dual-cache C frame renderer. We trace how a terminal parses text and commands out of one stream, inspect how `\r`, `\n`, and output buffering behave, build CSI cursor moves with `write_uint()` and default omission, compare `CUP`, `CHA`, and `CUF` behind a cursor paint cache, and add SGR colors with a second state cache that keeps color changes small and governs gap merging.

<img width="1774" height="887" alt="Cozy escape sequence night study" src="/images/notes/terminal/cozy-escape-sequence-night-study.png" />

## How a terminal reads a single byte stream

Ordinary text and control instructions travel down the same output pipe. When a program emits `\x1b[1;1HHi`, no separate control channel marks where the move ends and the text begins. Understanding that stream means separating the bytes a program sends, the internal state the terminal updates, and the characters drawn on screen.

A byte is a number from `0` to `255`, usually written in hexadecimal so bit patterns stay easy to spot. ASCII letter `H` is `0x48`, letter `i` is `0x69`, and `ESC` is `0x1B`. Those values carry no coordinates by themselves. The terminal tracks a cursor position with a row and column, and that cursor exists even when blinking cursor rendering is hidden.

Suppose the cursor starts at row 1, column 1 with open space to its right:

```text
             Column
             1 2 3 4

Start        ▮ . . .
Read H       H ▮ . .
Read i       H i ▮ .
```

Drawing `H` writes into column 1 and advances the cursor to column 2. Drawing `i` writes into column 2 and leaves the cursor at column 3. Writing normally overwrites existing cells rather than shifting neighboring text aside, which is easy to verify with carriage return (`\r`, `0x0D`):

```bash
$ printf 'ABCDE\rxy\r\n'
xyCDE
```

ASCII reserves byte values below `0x20` for control characters such as carriage return, line feed, tab, and `ESC`. Single control bytes cover only a few fixed actions, so `ESC` (`0x1B`, decimal 27) switches the terminal into a mode that reads parameterized commands. One common form is cursor positioning:

```text
Hexadecimal:  1B 5B 33 3B 34 48
Meaning:     ESC [  3  ;  4  H
```

`ESC[` introduces a Control Sequence Introducer (CSI). The `3` and `4` are ASCII digits (`0x33` and `0x34`), not binary values `0x03` and `0x04`. The semicolon separates parameters, and `H` finishes the sequence and selects cursor positioning to row 3, column 4 (one-based). That final `H` has the exact same byte value `0x48` as the printable `H` in `Hi`. Only the parser state tells the terminal whether `0x48` closes a command or draws a glyph.

For a complete example, trace `H i ESC[1;1H !` starting at row 1, column 1:

```text
Input consumed       Screen       Cursor position

H                    H            Row 1, column 2
Hi                   Hi           Row 1, column 3
Hi ESC[1;1H          Hi           Row 1, column 1
Hi ESC[1;1H !        !i           Row 1, column 2
```

Moving the cursor changes only where the next glyph lands. It never erases text already on screen. You can see the same overwrite with a relative left move, where `\033` makes `printf` emit the single `0x1B` byte:

```bash
$ printf 'Hi\033[2D!\r\n'
!i
```

Write boundaries never define command boundaries. Sending `ESC` in one write call and `[2D` in another produces the same effect as sending `ESC[2D` together, because the terminal keeps its parser state between reads.

<img width="960" height="480" alt="Anatomy of the CSI escape sequence ESC[3;4H and a step-by-step trace of H i ESC[1;1H ! showing parser state, cursor coordinates, and cell overwrite producing !i." src="/images/notes/terminal/csi-parser-and-cursor.svg" loading="lazy" decoding="async" />

One practical boundary applies throughout the examples below. ASCII characters take one byte and occupy one screen column. With UTF-8, a single character can span multiple bytes and occupy one column, two columns, or zero columns (combining marks), and writing past the right margin triggers line wrapping rules. Those details sit on top of this same ordered byte stream.

## Carriage return, line feed, and buffered output

Two single-byte control characters handle basic line movement: carriage return (`\r`, `0x0D`) returns the cursor to column 1 of the current row, and line feed (`\n`, `0x0A`) moves down one row while keeping the column. On Unix systems, sending `\n` to a terminal still lands at column 1 because the operating system's terminal driver commonly translates `0x0A` into `0x0D 0x0A` on output.

That driver layer explains why direct execution and hex inspection disagree:

```text
Program prints:     Hello\rJ\nworld
Terminal receives:  Hello 0D J 0D 0A world   -> "world" starts at column 1
With translation off: Hello 0D J 0A world    -> "world" starts at column 2
Piped into xxd:     Hello 0D J 0A world      -> raw byte written by program
```

To guarantee both motions regardless of driver flags, write `\r\n` explicitly. When reading hex dumps from `xxd`, remember that pipes bypass the terminal driver and show the raw bytes your program wrote, while dots on the right column mark nonprinting bytes rather than real period characters.

| Hexadecimal | Meaning |
|---|---|
| `1b` | `ESC` |
| `5b` | `[` |
| `3b` | `;` |
| `30` to `39` | ASCII digits `0` to `9` |
| `0d` | Carriage return (`\r`) |
| `0a` | Line feed (`\n`) |

### Buffering versus shrinking the stream

Calling `write()` once per instruction forces a system call for every small chunk. Appending those same instructions into a memory buffer and calling `write()` once produces an identical byte stream with far fewer system calls. For a 25-byte frame clearing the screen (`\x1b[2J`, 4 bytes), moving to row 1 column 1 (`\x1b[1;1H`, 6 bytes), drawing `Hi` (2 bytes), returning to row 1 column 1 (6 bytes), overwriting with `!` (1 byte), and parking at row 3 column 1 (6 bytes), the comparison is straightforward:

| Approach | Bytes sent | `write()` calls |
|---|---:|---:|
| One `write()` per instruction | 25 | 6 |
| Buffered into one memory array | 25 | 1 |

Buffering cuts system call count without shrinking byte count. Eliminating redundant instructions cuts byte count itself. When measuring a renderer, keep diagnostics on `stderr` so piping `stdout` into `xxd` stays clean, and track both numbers: bytes sent and system calls made. Production buffers also guard against overflow and loop on partial writes.

## Structure of a CSI sequence

In 7-bit form, every CSI command opens with `ESC[` (`0x1B 0x5B`), carries optional parameter bytes and optional intermediate bytes, and ends with one final byte. Because each role uses a disjoint byte range, the terminal knows immediately when parameters end and execution begins.

| Component | Hexadecimal range | ASCII range |
|---|---|---|
| Parameter bytes | `0x30` to `0x3F` | `0` through `?` |
| Intermediate bytes | `0x20` to `0x2F` | Space through `/` |
| Final byte | `0x40` to `0x7E` | `@` through `~` |

<img width="960" height="420" alt="Three-part breakdown of CSI sequence ESC[10;6H into 2-byte introducer, 4-byte ASCII parameters, and 1-byte final byte alongside CSI parameter, intermediate, and final byte ranges." src="/images/notes/terminal/csi-three-part-structure.svg" loading="lazy" decoding="async" />

Most rendering commands omit intermediate bytes and use three parts: introducer, parameters, and final byte. Because parameters are decimal ASCII text rather than binary integers, larger numbers take more bytes on the wire: `1` takes 1 byte (`31`), `10` takes 2 bytes (`31 30`), `120` takes 3 bytes (`31 32 30`), and `1024` takes 4 bytes (`31 30 32 34`).

Many terminal operations share this exact syntax:

| Sequence | Parameters | Final byte | Meaning |
|---|---|---|---|
| `ESC[2J` | `2` | `J` | Erase visible display |
| `ESC[10;6H` | `10;6` | `H` | Move cursor to row 10, column 6 (`CUP`) |
| `ESC[5C` | `5` | `C` | Move cursor right 5 columns (`CUF`) |
| `ESC[31m` | `31` | `m` | Set foreground color to red (`SGR`) |
| `ESC[?25l` | `?25` | `l` | Hide cursor |
| `ESC[?25h` | `?25` | `h` | Show cursor |
| `ESC[?2026h` | `?2026` | `h` | Begin synchronized update (where supported) |

The `?` byte falls inside `0x30` to `0x3F` and marks private terminal modes, where `h` enables a mode and `l` disables it.

When writing variable-length commands directly into an output buffer, calculate the worst-case size first, write directly into that space, and advance the buffer length by the actual byte count returned. For a 32-bit `unsigned int`, each coordinate takes at most 10 decimal digits, giving a worst-case `CUP` budget of 24 bytes: 2 bytes for `ESC[`, 10 for row, 1 for `;`, 10 for column, and 1 for `H`. Reserving 24 bytes, writing `ESC[10;6H`, and committing 7 bytes avoids temporary strings and formatting overhead from `printf()`.

## Encoding integers and CUP with default omission

Converting an unsigned integer to ASCII relies on consecutive digit codes (`'0'` is `0x30` through `'9'` at `0x39`). Taking `v % 10` yields the rightmost digit between `0` and `9`, adding `'0'` turns it into an ASCII character, and integer division `v /= 10` drops that digit. Repeating until `v == 0` produces digits in reverse order, so a short temporary array lets us reverse them into the destination buffer with no null terminator.

<img width="960" height="460" alt="Tracing write_uint(buf, 120) through modulo 10 and integer division by 10 to produce tmp ['0','2','1'] and reversing it into destination buf ['1','2','0'] (0x31 0x32 0x30)." src="/images/notes/terminal/write-uint-digit-extraction.svg" loading="lazy" decoding="async" />

Here is `write_uint()` paired with a zero-based `cup()` helper that converts C coordinates `(x, y)` into one-based terminal `(row, col)` order:

```c
static int write_uint(char *buf, unsigned int v) {
    char tmp[10];
    int n = 0;

    do {
        tmp[n++] = (char)('0' + v % 10);
        v /= 10;
    } while (v > 0);

    for (int i = 0; i < n; i++) {
        buf[i] = tmp[n - i - 1];
    }

    return n;
}

static size_t cup(char *p, unsigned int x, unsigned int y) {
    size_t pos = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    pos += (size_t)write_uint(p + pos, y + 1);
    p[pos++] = ';';
    pos += (size_t)write_uint(p + pos, x + 1);
    p[pos++] = 'H';

    return pos;
}
```

The `do ... while` loop guarantees that `0` writes `'0'` and returns `1`. Notice that `cup()` passes `y + 1` before `x + 1` because `CUP` expects row first and column second, both starting at `1`. When both parameters are explicit, its exact length is:

```text
length = 4 + digits(row) + digits(col)
```

For `CUP`, omitted parameters default to `1`. Dropping default values cuts bytes without changing where the cursor lands:

| Full sequence | Bytes | Short sequence | Bytes | Target |
|---|---:|---|---:|---|
| `ESC[1;1H` | 6 | `ESC[H` | 3 | Row 1, column 1 |
| `ESC[10;1H` | 7 | `ESC[10H` | 5 | Row 10, column 1 |
| `ESC[1;6H` | 6 | `ESC[;6H` | 5 | Row 1, column 6 |
| `ESC[10;6H` | 7 | `ESC[10;6H` | 7 | Row 10, column 6 |

A short variant checks zero-based `y != 0` and `x != 0`:

```c
static size_t cup_short(char *p, unsigned int x, unsigned int y) {
    size_t pos = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    if (y != 0) {
        pos += (size_t)write_uint(p + pos, y + 1);
    }
    if (x != 0) {
        p[pos++] = ';';
        pos += (size_t)write_uint(p + pos, x + 1);
    }
    p[pos++] = 'H';

    return pos;
}
```

Default omission saves up to 3 bytes on `ESC[H`, yet once neither coordinate is `1`, `CUP` cannot shrink any further on its own.

## Relative moves, CHA, CUF, and the cursor cache

When the cursor is already on the target row, repeating the row number wastes bytes. Two additional CSI commands drop the row, and carriage return handles column 1 in a single byte:

| Command | Sequence | Meaning | Parameter kind | Add 1? | Default |
|---|---|---|---|---|---|
| `CUP` | `ESC[row;colH` | Absolute row and column | Position | Yes | `1;1` |
| `CHA` | `ESC[colG` | Absolute column on current row | Position | Yes | `1` (`ESC[G`) |
| `CUF` | `ESC[nC` | Relative columns right | Distance | No | `1` (`ESC[C`) |
| `CR` | `\r` (`0x0D`) | Column 1 on current row | None | No | N/A |

<img width="960" height="440" alt="Row 5 cursor at column 10 moving to column 13, comparing 7-byte CUP ESC[5;13H, 5-byte CHA ESC[13G, and 4-byte CUF ESC[3C." src="/images/notes/terminal/cup-cha-cuf-comparison.svg" loading="lazy" decoding="async" />

Do not add `1` to `CUF`. Moving from zero-based column `9` to `12` gives distance `12 - 9 = 3`, identical to one-based `13 - 10 = 3`. Adding `1` would overshoot by a column. `CUF` stops at the right edge instead of wrapping to the next row.

Explicit byte formulas make comparing candidates exact:

```text
CUP: 4 + digits(row) + digits(col)
CHA: 3 + digits(col)
CUF: 3 + digits(distance)
```

For any move to the right on row 40:

| Current col | Target col | `CUP` | `CHA` | `CUF` |
|---:|---:|---|---|---|
| 10 | 13 | `ESC[40;13H` (8) | `ESC[13G` (5) | `ESC[3C` (4) |
| 10 | 25 | `ESC[40;25H` (8) | `ESC[25G` (5) | `ESC[15C` (5) |
| 5 | 105 | `ESC[40;105H` (9) | `ESC[105G` (6) | `ESC[100C` (6) |
| 95 | 105 | `ESC[40;105H` (9) | `ESC[105G` (6) | `ESC[10C` (5) |
| 99 | 100 | `ESC[40;100H` (9) | `ESC[100G` (6) | `ESC[C` (3) |

When moving right, `distance = target - current` is always strictly smaller than `target` (because `current >= 1`), so `digits(distance) <= digits(target)`. That means `CUF` always ties or beats `CHA` going right. `CHA` remains useful when moving left on the same row (say column 20 to column 5 with `ESC[5G`, 4 bytes instead of 7) or when the current column is unknown on a known row. For left-to-right row rendering, runs progress rightward, so Cursor Backward (`CUB`, `ESC[nD`) is not needed in the candidate set. Returning to column 1 beats every CSI sequence because `\r` takes 1 byte compared to 3 bytes for `ESC[G`.

### Tracking position with a paint cache

`CUP` works from anywhere because it names both coordinates. `CHA` and `\r` require knowing the current row, and `CUF` requires knowing both row and column. A renderer tracks its belief about the terminal cursor in a paint cache (`cx`, `cy`, initialized to `-1, -1` for unknown).

At startup, after unexpected output, or after a screen clear (`ESC[2J` does not promise to home the cursor), the cache stays unknown so `best_move()` falls back to `CUP`. Once the cache holds a known row and column, `best_move()` picks the shortest legal option:

1. Return `0` bytes immediately if `(cx, cy) == (x, y)`.
2. Build `CUP` as the baseline, and return it immediately if `cx < 0`, `cy < 0`, or `cy != y`.
3. Return `\r` (1 byte) if `x == 0`.
4. Compare `CHA` and (when `x > cx`) `CUF`, keeping whichever writes fewer bytes.

Correctness depends on keeping `(cx, cy)` honest. If the cache thinks the cursor sits at column 0 while the real cursor sits at column 5, emitting `ESC[8C` to reach column 8 lands on column 13 and shifts every later glyph sideways.

## SGR colors, persistence, and gap merging

Select Graphic Rendition (`SGR`) uses the same CSI layout with final byte `m` (`0x6D`). Three rules govern how colors behave in the stream:

1. `SGR` is persistent modal state rather than a per-cell tag. Sending `ESC[31m` draws nothing by itself and colors every subsequent glyph red until another `SGR` replaces it.
2. Cursor moves never alter the active `SGR` state.
3. A renderer stores the last colors it emitted (`cur_fg`, `cur_bg`, and `cur_attrs`) as a second cache beside the cursor paint cache, emitting `SGR` only when the next run needs a different style.

Common single-number attributes include `0` (reset all colors and attributes to default), `1` (bold), `2` (dim), `3` (italic), `4` (underline), `7` (reverse video), and `9` (strikethrough). Multiple codes combine left to right inside one sequence, such as `ESC[1;31;44m` for bold red text on a blue background. Putting `0` first (`ESC[0;1;33;44m`) clears earlier attributes before applying new ones.

### Reading color codes as two digits

Treat basic color codes as a two-digit address: the tens digit picks foreground (`3`) or background (`4`), and the ones digit picks color `0` to `7`, extended mode (`8`), or terminal default (`9`).

| Target | `0` black | `1` red | `2` green | `3` yellow | `4` blue | `5` magenta | `6` cyan | `7` white | `8` extended | `9` default |
|---|---|---|---|---|---|---|---|---|---|---|
| `3x` (`fg`) | `30` | `31` | `32` | `33` | `34` | `35` | `36` | `37` | `38` | `39` |
| `4x` (`bg`) | `40` | `41` | `42` | `43` | `44` | `45` | `46` | `47` | `48` | `49` |

Bright versions of the same eight colors use `90` to `97` for foreground and `100` to `107` for background. Representing basic colors in C as `0` to `7` (with `-1` for default) makes encoding `30 + fg` or `40 + bg` and decoding `v - 30` or `v - 40` symmetric. Default means the user's terminal theme foreground or background rather than a fixed black or white.

### 256-color palette and 24-bit truecolor

When the ones digit is `8` (`38` for foreground, `48` for background), the next parameter chooses the format and tells the parser how many trailing numbers belong to that single color setting:

- Format `5` (`38;5;n` or `48;5;n`) reads one palette index `0` to `255`.
- Format `2` (`38;2;r;g;b` or `48;2;r;g;b`) reads three RGB channels `0` to `255`.

The 256-color table splits into four blocks:

| Index range | Colors |
|---|---|
| `0` to `7` | Standard 8 colors matching `30` to `37` |
| `8` to `15` | Bright 8 colors |
| `16` to `231` | 6x6x6 RGB cube: `16 + 36*r + 6*g + b` for `r`, `g`, `b` in `0` to `5` |
| `232` to `255` | 24 shades of gray from dark to light |

In that cube, index `208` is orange (`208 - 16 = 192 = 36*5 + 6*2 + 0`), though user terminal themes can remap palette slots. Truecolor (`38;2;0;200;255`) bypasses any lookup table and sends exact RGB channels directly. Both extended forms can sit beside other parameters in one sequence, as in `ESC[1;38;5;208;44m`.

Higher color precision costs substantially more bytes on the wire:

| Red foreground sequence | Bytes | Color mode |
|---|---:|---|
| `ESC[31m` | 5 | 8-color ANSI |
| `ESC[38;5;196m` | 11 | 256-color palette |
| `ESC[38;2;255;0;0m` | 15 | 24-bit truecolor RGB (up to 19 with three 3-digit channels) |

One truecolor switch costs more than three 4-byte `CUF` moves, which makes caching `SGR` state critical.

### Persistence across cursor moves and gap merging

Trace `ESC[31m A B ESC[3C C ESC[0m D` from left to right. `A` and `B` draw in red, `ESC[3C` skips three cells without touching the active color, `C` still draws in red with no new `SGR` byte before it, `ESC[0m` resets to default, and `D` draws in default.

<img width="960" height="420" alt="Stream timeline of ESC[31m A B ESC[3C C ESC[0m D showing active red SGR state passing straight through the 3-column cursor move so C draws in red until ESC[0m resets to default." src="/images/notes/terminal/sgr-state-across-cursor-move.svg" loading="lazy" decoding="async" />

That persistence directly decides whether gap merging pays off. Suppose `a` and `b` both changed in red, separated by three unchanged dots in the default color:

```text
cells:   a    .       .       .       b
colors: red  default default default red
```

| Strategy | Gap bytes emitted | Extra `SGR` bytes | Total |
|---|---|---:|---:|
| Jump over gap | `ESC[3C` | 0 | 4 bytes |
| Rewrite gap | `ESC[39m` + `...` + `ESC[31m` | 10 | 13 bytes |

Rewriting beats jumping only when the gap cells already match the active `SGR` state. If those three dots were also red, sending three red characters costs 3 bytes with zero color switches, beating the 4-byte `ESC[3C`. When gap colors differ, jumping leaves the active color intact for `b` and avoids expensive color flips.

### Spans, delta updates, and unknown state

To skip redundant `SGR` codes, a renderer groups adjacent changed cells that share identical `fg`, `bg`, and `attrs` into one span, checks the `SGR` cache once at the start of the span, emits only fields that changed, and writes every character in the span with no `SGR` in between. If an attribute turns off (such as leaving bold), emitting `0` first and re-sending the remaining active fields is simpler than tracking individual off codes (`22`, `23`, `24`, `27`, `29`). Initializing `cur_fg`, `cur_bg`, and `cur_attrs` to an impossible sentinel (`0xFFFFFFFF` in packed form, or `99` in our compact demo below) forces the first span to emit a clean state, matching the `(-1, -1)` sentinel on the cursor cache.

## Complete dual-cache frame renderer

This complete C11 program (`ch1_renderer.c`) puts both caches in one `struct out`: `(cx, cy)` for cursor position and `(cur_fg, cur_bg)` for active color. It renders a five-run status bar twice, once naively (`CUP` and full `SGR` on every run) and once with `best_move()` and delta `put_sgr()`, writes the smart buffer to `stdout`, and prints both byte counts to `stderr`.

```c
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static int write_uint(char *buf, unsigned int v) {
    char tmp[10];
    int n = 0;

    do {
        tmp[n++] = (char)('0' + v % 10);
        v /= 10;
    } while (v > 0);

    for (int i = 0; i < n; i++) {
        buf[i] = tmp[n - i - 1];
    }

    return n;
}

static size_t cup(char *p, int x, int y) {
    size_t pos = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    pos += (size_t)write_uint(p + pos, (unsigned int)y + 1);
    p[pos++] = ';';
    pos += (size_t)write_uint(p + pos, (unsigned int)x + 1);
    p[pos++] = 'H';

    return pos;
}

static size_t cha(char *p, int x) {
    size_t pos = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    pos += (size_t)write_uint(p + pos, (unsigned int)x + 1);
    p[pos++] = 'G';

    return pos;
}

static size_t cuf(char *p, int n) {
    size_t pos = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    pos += (size_t)write_uint(p + pos, (unsigned int)n);
    p[pos++] = 'C';

    return pos;
}

static size_t best_move(char *p, int cx, int cy, int x, int y) {
    if (cx == x && cy == y) {
        return 0;
    }

    size_t best = cup(p, x, y);
    if (cx < 0 || cy < 0 || cy != y) {
        return best;
    }

    if (x == 0) {
        p[0] = '\r';
        return 1;
    }

    char tmp[24];
    size_t n = cha(tmp, x);
    if (n < best) {
        memcpy(p, tmp, n);
        best = n;
    }

    if (x > cx) {
        n = cuf(tmp, x - cx);
        if (n < best) {
            memcpy(p, tmp, n);
            best = n;
        }
    }

    return best;
}

#define UNKNOWN 99

struct out {
    char buf[1024];
    size_t len;
    int cx, cy;         /* paint cache: expected cursor x, y */
    int cur_fg, cur_bg; /* SGR cache: active terminal fg, bg */
};

static void put_sgr(struct out *o, int fg, int bg) {
    if (fg == o->cur_fg && bg == o->cur_bg) {
        return;
    }

    char *p = o->buf + o->len;
    size_t pos = 0;
    int wrote = 0;

    p[pos++] = '\x1b';
    p[pos++] = '[';
    if (fg != o->cur_fg) {
        pos += (size_t)write_uint(p + pos, (unsigned int)(fg < 0 ? 39 : 30 + fg));
        wrote = 1;
    }
    if (bg != o->cur_bg) {
        if (wrote) {
            p[pos++] = ';';
        }
        pos += (size_t)write_uint(p + pos, (unsigned int)(bg < 0 ? 49 : 40 + bg));
    }
    p[pos++] = 'm';
    o->len += pos;
    o->cur_fg = fg;
    o->cur_bg = bg;
}

struct run {
    int x, y;
    const char *text;
    int fg, bg; /* 0 to 7, or -1 for default */
};

static void put_text(struct out *o, const char *s) {
    size_t n = strlen(s);

    memcpy(o->buf + o->len, s, n);
    o->len += n;
    o->cx += (int)n;
}

static void put_move(struct out *o, int smart, int x, int y) {
    if (smart) {
        o->len += best_move(o->buf + o->len, o->cx, o->cy, x, y);
    } else {
        o->len += cup(o->buf + o->len, x, y);
    }
    o->cx = x;
    o->cy = y;
}

static void put_raw(struct out *o, const char *s) {
    size_t n = strlen(s);

    memcpy(o->buf + o->len, s, n);
    o->len += n;
}

static void render(struct out *o, int smart, const struct run *r, size_t n) {
    o->len = 0;
    o->cx = o->cy = -1;
    o->cur_fg = o->cur_bg = UNKNOWN;
    put_raw(o, "\x1b[2J");

    for (size_t i = 0; i < n; i++) {
        put_move(o, smart, r[i].x, r[i].y);
        if (!smart) {
            o->cur_fg = o->cur_bg = UNKNOWN;
        }
        put_sgr(o, r[i].fg, r[i].bg);
        put_text(o, r[i].text);
    }

    put_raw(o, "\x1b[0m");
    put_move(o, smart, 0, 3);
}

int main(void) {
    static const struct run runs[] = {
        {0, 0, "CPU", 6, -1},   /* cyan */
        {4, 0, "42%", -1, -1},  /* default */
        {10, 0, "MEM", 6, -1},  /* cyan */
        {14, 0, "61%", -1, -1}, /* default */
        {0, 1, "OK", 2, -1},    /* green */
    };
    size_t n = sizeof runs / sizeof runs[0];

    struct out naive, smart;
    render(&naive, 0, runs, n);
    render(&smart, 1, runs, n);

    if (write(STDOUT_FILENO, smart.buf, smart.len) < 0) {
        return 1;
    }
    fprintf(stderr, "naive: %zu bytes, smart: %zu bytes\n", naive.len, smart.len);
    return 0;
}
```

Compile and run it:

```bash
cc -std=c11 -Wall -Wextra -o ch1_renderer ch1_renderer.c
./ch1_renderer
```

It draws `CPU` and `MEM` in cyan, `42%` and `61%` in default colors, and `OK` in green on row 2, then prints `naive: 100 bytes, smart: 80 bytes` on `stderr`.

| Run | Move chosen | `SGR` cache before | `SGR` sent | Bytes (move + `SGR` + text) |
|---|---|---|---|---|
| `CPU` | `ESC[1;1H` (6 `CUP`) | unknown | `ESC[36;49m` (8) | `6 + 8 + 3 = 17` |
| `42%` | `ESC[5G` (4 `CHA`) | cyan, default | `ESC[39m` (5) | `4 + 5 + 3 = 12` |
| `MEM` | `ESC[3C` (4 `CUF`) | default, default | `ESC[36m` (5) | `4 + 5 + 3 = 12` |
| `61%` | `ESC[1C` (4 `CUF`) | cyan, default | `ESC[39m` (5) | `4 + 5 + 3 = 12` |
| `OK` | `ESC[2;1H` (6 `CUP`) | default, default | `ESC[32m` (5) | `6 + 5 + 2 = 13` |

Adding `ESC[2J` (4 bytes), `ESC[0m` (4 bytes), and the final park `ESC[4;1H` (6 bytes) yields `66 + 4 + 4 + 6 = 80` bytes (saving 20 bytes, or 20%, over the 100-byte naive stream). Swapping `cup()` for `cup_short()` shrinks `ESC[1;1H` to `ESC[H`, `ESC[2;1H` to `ESC[2H`, and `ESC[4;1H` to `ESC[4H`, trimming another 7 bytes down to 73 bytes. Keeping full `cup()` here matches the trace diagram below.

### Why `put_text` and `put_raw` must stay separate

One line separates `put_text()` from `put_raw()`: `o->cx += (int)n`. Visible text advances the cursor across screen columns, while escape sequences like `ESC[2J` and `ESC[0m` draw nothing and leave the cursor untouched. If `put_raw()` mistakenly added the 4 bytes of `ESC[0m` to `cx` after `"CPU"` (real `cx = 3`), the cache would jump to `cx = 7`. Aiming at column `10` would emit `ESC[3C` (`10 - 7`), placing the real cursor at column `6` and drawing four cells too far left. In UTF-8 output, `o->cx` must also advance by display cell width rather than raw byte length.

<img width="960" height="500" alt="Dual-cache render trace for ch1_renderer.c reducing 100 bytes to 80 bytes across five status bar runs, paired with the put_text vs put_raw cache rule and cursor desync trace when ESC[0m advances cx." src="/images/notes/terminal/sgr-dual-cache-and-put-text-vs-raw.svg" loading="lazy" decoding="async" />

Look at the three gaps on row 1 of the status bar. Each skipped cell holds default foreground and default background, so only a gap reached with active state `default, default` can be rewritten without extra `SGR` sequences:

| Gap | Cells | Active `SGR` | Matches gap? | Jump | Rewrite |
|---|---:|---|---|---|---|
| `CPU` to `42%` | 1 | cyan, default | No | `ESC[5G` (4 B) | Needs `SGR` changes |
| `42%` to `MEM` | 3 | default, default | Yes | `ESC[3C` (4 B) | `"   "` (3 B), saves 1 B |
| `MEM` to `61%` | 1 | cyan, default | No | `ESC[1C` (4 B) | Needs `SGR` changes |

Only the middle gap qualifies, trading a 4-byte `CUF` for three plain spaces. Across a screen full of small gaps, that rule compounds fast.

## Check yourself on paper

1. How many bytes is `ESC[12;80H`? How many bytes is the `CHA` sequence for column 80 on the same row?
2. The cursor is at zero-based `(10, 4)` and the target is `(13, 4)`. Which move does `best_move()` pick?
3. Active `SGR` is foreground red and background default, and the next run needs foreground red and background blue. What does `put_sgr()` emit?

---

1. `ESC[12;80H` is 8 bytes (`4 + 2 + 2`). `CHA` (`ESC[80G`) is 5 bytes (`3 + 2`).
2. Zero-based `(13, 4)` is row 5, column 14. `CUP` (`ESC[5;14H`) is 7 bytes, `CHA` (`ESC[14G`) is 5 bytes, and `CUF` (`ESC[3C`) is 4 bytes, so `CUF` wins.
3. `ESC[44m`. Only the background changed, so foreground is skipped.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): look for `CSI Ps ; Ps H` (`CUP`), `CSI Ps G` (`CHA`), `CSI Ps C` (`CUF`), and `CSI Pm m` (`SGR`)
- [ECMA-48: Control Functions for Coded Character Sets](https://ecma-international.org/publications-and-standards/standards/ecma-48/): section 5.4 on control sequences and section 8.3.117 on Select Graphic Rendition
