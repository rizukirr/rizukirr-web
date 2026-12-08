---
title: "Escape Sequence [Part 4]"
date: 2026-12-08
tag: ["terminal", "libterm", "c"]
summary: "How SGR color codes (ESC[...m) work, why color state persists across cursor moves and gates gap merging, and how a terminal renderer avoids redundant SGR with spans and a color cache."
part: 5
draft: false
---

In the [previous part](/blog/terminal/04-escape-sequence-part-3/), we tracked the terminal's cursor position so we could pick the shortest movement command among CUP, CHA, and CUF, and we saw a preview of gap merging where rewriting untouched cells between two changes can sometimes beat jumping over them. Rewriting untouched cells is only safe when the colors and text attributes currently active on the terminal match what those cells should display. In this part, we learn how SGR color codes (`ESC[...m`) work from 8-color ANSI to 256-color palettes and 24-bit truecolor, trace why SGR state survives cursor moves and decides gap merging, see how a renderer skips redundant SGR with spans and a color cache, and build three small C programs ending with a dual-cache frame renderer.

<img width="1774" height="887" alt="Cozy Escape Sequence Night Study" src="/images/notes/terminal/cozy-terminal-night-study-04.png" />

## Three rules to keep in mind

Before reading any C code, it helps to hold onto the mental model of how colors travel through the terminal byte stream. Most of a renderer's color logic exists to avoid emitting SGR, and that logic only makes sense once SGR state is clear.

1. SGR is a persistent drawing setting, not a property attached to a single cell. Sending `ESC[31m` does not color anything by itself. It tells the terminal to draw in red from this point onward, so every character that arrives after it comes out red until another SGR changes the setting.
2. Cursor moves do not change the SGR state. After moving the cursor anywhere on screen, the next character is still drawn in whatever foreground, background, and attributes were last set.
3. A terminal renderer keeps a record of the last colors it sent (`cur_fg`, `cur_bg`, and `cur_attrs`), and it only emits SGR when a cell needs something different. This is the second terminal state cache, sitting right beside the cursor position cache.

| Term | Meaning |
|---|---|
| SGR (Select Graphic Rendition) | The CSI sequence `ESC[ params m`, using the same CSI shape from [Escape Sequence [Part 2]](/blog/terminal/03-escape-sequence-part-2/) with final byte `m` |
| Foreground (`fg`) | The color of the character glyph itself |
| Background (`bg`) | The color of the cell behind the character |
| Attribute | A text style flag such as bold, dim, italic, underline, reverse, or strike |
| Default color | Whatever foreground or background color the user's terminal theme defines, rather than a fixed color like black |
| SGR cache | The renderer's saved `cur_fg`, `cur_bg`, and `cur_attrs` fields recording the active colors on the terminal right now |

## SGR codes and color mode byte costs

Every SGR command starts with the two-byte CSI introducer `ESC[` (`0x1B 0x5B`), carries zero or more semicolon-separated numeric parameters written as ASCII digits, and ends with the final byte `m` (`0x6D`).

| Code | Meaning | Code | Meaning |
|---|---|---|---|
| `0` | Reset all colors and attributes to default | `30-37` | Foreground: black, red, green, yellow, blue, magenta, cyan, white |
| `1` | Bold | `39` | Foreground: default |
| `2` | Dim | `40-47` | Background: same 8 colors |
| `3` | Italic | `49` | Background: default |
| `4` | Underline | `38;5;n` | Foreground: color `n` from the 256-color palette |
| `7` | Reverse video | `48;5;n` | Background: color `n` from the 256-color palette |
| `9` | Strikethrough | `38;2;r;g;b` | Foreground: 24-bit truecolor RGB |
| | | `48;2;r;g;b` | Background: 24-bit truecolor RGB |

You can combine several codes in one sequence by separating them with semicolons. The terminal applies each parameter from left to right. For example, `ESC[1;31;44m` turns bold on (`1`), sets the foreground to red (`31`), and sets the background to blue (`44`), so every character printed afterward appears as bold red text on a blue background. Putting `0` at the front, as in `ESC[0;1;33;44m`, clears any earlier foreground, background, and attributes first, then applies bold (`1`), yellow foreground (`33`), and blue background (`44`) so no prior state carries over.

### Reading SGR color codes as two digits

Instead of memorizing twenty separate color numbers, read each SGR color parameter as a two-digit address:

1. The tens digit chooses what to color: `3` means foreground (the text) and `4` means background (the cell behind it).
2. The ones digit chooses which color: `0` to `7` pick one of the 8 basic colors, `8` introduces an extended color, and `9` means the terminal's default color.

Pick a row (tens digit) and a column (ones digit) to find any code:

| Target | `0` black | `1` red | `2` green | `3` yellow | `4` blue | `5` magenta | `6` cyan | `7` white | `8` extended | `9` default |
|---|---|---|---|---|---|---|---|---|---|---|
| `3x` (`fg`) | `30` | `31` | `32` | `33` | `34` | `35` | `36` | `37` | `38;...` | `39` |
| `4x` (`bg`) | `40` | `41` | `42` | `43` | `44` | `45` | `46` | `47` | `48;...` | `49` |

So `31` is foreground red, `46` is background cyan, `39` returns foreground to default, and `49` returns background to default. Terminals also accept `90` to `97` and `100` to `107` for the bright versions of the same eight colors, using the exact same `0` to `7` ones digit.

That layout makes both encoding and decoding straightforward in C when colors are stored as `0` to `7` (or `-1` for default). An encoder starts from a color number and adds `30` or `40` (`30 + fg`, `40 + bg`), while a parser checks the range and subtracts `30` or `40` to recover the position inside the range, the same offset idea as `'0' + digit` in reverse:

| Branch | Example | What it does | Result |
|---|---:|---|---|
| `v == 0` | `0` | reset everything | `fg = -1`, `bg = -1` |
| `30 <= v <= 37` | `32` | `v - 30` drops the tens digit | `fg = 2` (green) |
| `v == 39` | `39` | default foreground | `fg = -1` |
| `40 <= v <= 47` | `41` | `v - 40` drops the tens digit | `bg = 1` (red) |
| `v == 49` | `49` | default background | `bg = -1` |

Column `8` (`38;...` and `48;...`) is the entry point to extended colors.

### Inside extended color codes

The standard codes `30-37` and `40-47` only cover eight colors. To go beyond them, SGR uses extended color sequences like `ESC[38;5;208m` and `ESC[38;2;0;200;255m`. Unlike `ESC[1;31;44m` (which packs three independent settings into one sequence), an extended color is a single setting that consumes three or five semicolon-separated parameters.

The terminal parses parameters left to right. `38` introduces an extended foreground color (`48` does the same for background), and the parameter right after it picks the format, which tells the terminal how many following numbers belong to that color:

- Format `5` selects the 256-color palette and consumes one following number (`0` to `255`), so `38;5;208` takes three parameters total and sets the foreground to palette entry `208`.
- Format `2` selects 24-bit RGB truecolor and consumes three following numbers (`r`, `g`, `b`, each `0` to `255`), so `38;2;0;200;255` takes five parameters total and sets the foreground to red `0`, green `200`, blue `255`.

Because the terminal knows exactly how many numbers each format consumes, you can still combine extended colors with other SGR codes in one sequence. For example, `ESC[1;38;5;208;44m` enables bold (`1`), sets the foreground to palette color `208` (`38;5;208`), and sets the background to blue (`44`). To set the background instead of the foreground, replace `38` with `48` (`48;5;208` or `48;2;0;200;255`).

In format `5`, the terminal looks up the index in a 256-color table divided into four blocks:

| Index range | Colors |
|---|---|
| `0-7` | Same 8 standard colors as `30-37` |
| `8-15` | Bright versions of those 8 colors |
| `16-231` | A 6x6x6 RGB color cube: `index = 16 + 36*r + 6*g + b`, with `r`, `g`, `b` from `0` to `5` |
| `232-255` | 24 shades of gray from dark to light |

That cube formula explains why index `208` is orange:

```text
208 - 16 = 192
192 = 36*5 + 6*2 + 0   (r = 5, g = 2, b = 0)
full red + a little green + no blue = orange
```

One catch with the 256-color palette is that a user's terminal theme can remap palette slots, so index `208` is orange by convention rather than by strict guarantee.

Format `2` skips any lookup table. `38;2;0;200;255` sends the exact RGB channels directly (red `0`, green `200`, blue `255`, a light sky blue), so it renders the same color on every terminal with truecolor support.

<img width="960" height="490" alt="Parsing extended SGR color sequences ESC[38;5;208m (256-color palette) and ESC[38;2;0;200;255m (24-bit truecolor RGB), plus the four-block 256-color table and orange index 208 math." src="/images/notes/terminal/sgr-extended-colors-256-truecolor.svg" loading="lazy" decoding="async" />

### Color mode byte costs

The more precise the color, the more bytes it costs on the wire. All three of these sequences set a red foreground:

| Sequence | Bytes | Color mode |
|---|---:|---|
| `ESC[31m` | 5 | 8-color ANSI |
| `ESC[38;5;196m` | 11 | 256-color palette |
| `ESC[38;2;255;0;0m` | 17 | 24-bit truecolor RGB (up to 19 with three 3-digit channels) |

<img width="960" height="440" alt="Breakdown of SGR sequence ESC[1;31;44m applied left to right and byte cost comparison of 8-color (5 bytes), 256-color (11 bytes), and truecolor (17 bytes) red foreground codes." src="/images/notes/terminal/sgr-sequence-and-color-costs.svg" loading="lazy" decoding="async" />

In truecolor mode, a single foreground change takes 17 bytes (and up to 19 bytes for a color like `ESC[38;2;255;255;255m`). Compare that with a relative cursor move like `ESC[3C` at 4 bytes: one truecolor switch costs more than three cursor moves combined. That steep cost is why the SGR cache matters even more in truecolor mode and why gap merging must avoid triggering unnecessary color switches.

## SGR state persists across cursor moves

Because SGR is a modal setting in the terminal emulator, moving the cursor does not reset or alter it. Trace this stream from left to right:

```text
ESC[31m   A   B   ESC[3C   C   ESC[0m   D
```

1. `ESC[31m` sets the active foreground to red and draws nothing.
2. `A` and `B` draw in red at consecutive columns.
3. `ESC[3C` moves the cursor three columns to the right while leaving the skipped cells untouched and leaving the active SGR setting at red.
4. `C` draws in red, even though it sits three columns past `B`.
5. `ESC[0m` resets all attributes and colors back to the terminal default.
6. `D` draws in the default color.

<img width="960" height="420" alt="Stream timeline of ESC[31m A B ESC[3C C ESC[0m D showing active red SGR state passing straight through the 3-column cursor move so C draws in red until ESC[0m resets to default." src="/images/notes/terminal/sgr-state-across-cursor-move.svg" loading="lazy" decoding="async" />

Keep that stream timeline in mind. Cursor positioning commands move the write head, while SGR commands change the ink loaded into it. Jumping across columns never washes the ink away.

## Why SGR state decides gap merging

Now apply that rule to a real rendering decision on one row. Suppose `a` and `b` both changed and should be drawn in red, while the three dots between them did not change and are already on screen in the default color:

```text
cells:   a    .       .       .       b
colors: red  default default default red
```

We have two ways to get from `a` to `b`:

| Strategy | Bytes emitted for the gap | Extra SGR bytes | Gap total |
|---|---|---:|---:|
| Option A: cursor move | `ESC[3C` | 0 | 4 bytes |
| Option B: merge and rewrite | `ESC[39m` + `...` + `ESC[31m` | 10 | 13 bytes |

Under Option A, we draw `a`, jump over the three unchanged cells with `ESC[3C` (4 bytes), and draw `b`. Because the cursor move leaves the active SGR state at red, `b` already has the exact color it needs and no SGR sequence is required.

Under Option B, we try to avoid the cursor move by rewriting the three dots between `a` and `b`. The problem is that the active setting after drawing `a` is red, while those dots must appear in the default color. To preserve them accurately, we have to emit `ESC[39m` (5 bytes) before the dots and `ESC[31m` (5 bytes) before `b`, adding 10 bytes of SGR on top of the 3 character bytes. That turns a 4-byte move into 13 bytes, and in truecolor mode the penalty is far worse.

<img width="960" height="460" alt="Comparison on row a . . . b between Option A jumping across the default gap with ESC[3C (4 bytes) and Option B merging and rewriting the gap with ESC[39m and ESC[31m (13 bytes total, 10 extra SGR bytes)." src="/images/notes/terminal/sgr-gap-merging-cost.svg" loading="lazy" decoding="async" />

Merging only pays off when the gap's cells already match the SGR state in effect. If those three dots were also red, rewriting them would cost 3 bytes with zero SGR changes, beating the 4-byte `ESC[3C` move. When the gap colors differ, jumping across the gap is cheaper and keeps the active SGR intact for `b`.

## How a renderer avoids sending redundant SGR

Sending an SGR sequence before every single character wastes far more bytes than the text itself, especially across long runs of identically styled cells. To solve that, a terminal renderer splits each run of changed cells into spans: back-to-back cells that share the exact same foreground, background, and attributes. It checks the SGR cache once at the start of a span, emits SGR only when that span differs from the active terminal state, and then writes every character in the span with no SGR in between.

Here is the core span loop stripped down to its essential steps:

```c
while (i < count) {
  span_fg    = cells[i].fg & COLOR_MASK;
  span_bg    = cells[i].bg & COLOR_MASK;
  span_attrs = cells[i].fg & ATTR_MASK;     /* attrs can be packed in the top bits of fg */

  if (span_fg != cache.cur_fg || span_bg != cache.cur_bg ||
      span_attrs != cache.cur_attrs) {      /* (1) differs from the cache? */
    emit_sgr(span_fg, span_bg, span_attrs); /* (2) send SGR */
    cache.cur_fg = span_fg;                 /* (3) update the cache */
    cache.cur_bg = span_bg;
    cache.cur_attrs = span_attrs;
  }

  j = i + 1;                                /* (4) extend the span while colors match */
  while (j < count && /* same fg, bg, attrs as cells[i] */)
    j++;

  /* (5) write the characters of cells[i..j-1], no SGR between them */
  i = j;
}
```

Separating `span_fg`, `span_bg`, and `span_attrs` (for example by masking attribute bits out of a packed integer field) lets the loop compare all three style components cleanly against the renderer's cached state.

Trace that loop with concrete values. Take a 4-cell run `R R B B`, where `R` is red on default, `B` is blue on default, and the cache already holds `cur_fg = red`:

| Pass | `i` | Span | (1) Cache match? | (2) Sends | Cache after | (5) Writes |
|---:|---:|---|---|---|---|---|
| 1 | 0 | cells 0-1 | `red == red`, yes | nothing | red | `R R` |
| 2 | 2 | cells 2-3 | `blue != red`, no | `ESC[34m` (5 B) | blue | `B B` |

The emitted stream is `R R ESC[34m B B`: just one SGR sequence for all four cells.

<img width="960" height="480" alt="Trace of a renderer splitting R R B B into Span 1 (cache hit, no SGR) and Span 2 (cache miss, emits ESC[34m), alongside delta emission reset rules and the 0xFFFFFFFF unknown cache sentinel." src="/images/notes/terminal/libterm-sgr-span-cache.svg" loading="lazy" decoding="async" />

### Emitting only what changed

When a span misses the cache, the emitter can trim bytes one step further by sending only the fields that actually changed. If only the foreground changed from red to blue while the background and attributes stayed identical, sending `ESC[34m` is shorter than re-sending the foreground, background, and every attribute together.

There is one practical exception: when an attribute turns off (for example, switching from bold back to plain text), emitting `0` (reset) first and then re-emitting the desired foreground, background, and remaining attributes is simpler and less error-prone than tracking a separate "off" code for every individual attribute (`22`, `23`, `24`, `27`, `29`).

### Handling unknown state with a sentinel

When a program starts, redraws the whole screen, or recovers from an aborted frame, it cannot assume anything about what colors the terminal currently has loaded. Setting `cur_fg`, `cur_bg`, and `cur_attrs` to an impossible sentinel value such as `0xFFFFFFFF` means "unknown". That guarantees the very first span fails the cache check in step (1) and emits a clean SGR sequence. It is the exact same invalidation pattern as setting `cur_x = -1` for the cursor position cache in the previous part.

## Exercise 1: Writing SGR by hand and watching it stay in effect

Seeing SGR codes in a reference table is one thing, and watching them run on your own terminal makes the state rules stick. In this exercise, you will send each kind of SGR sequence by hand (single codes, combined codes, 256-color palette, and 24-bit truecolor) and verify the two behaviors gap merging depends on: an active setting survives a cursor move, and it stays active until something resets it.

Create a file called `s4_ex1.c`:

```c
#include <stdio.h>

int main(void) {
  printf("\x1b[2J\x1b[H"); /* clear, cursor to row 1 col 1 */

  /* 1. one code per sequence */
  printf("\x1b[31m" "red " "\x1b[32m" "green " "\x1b[39m" "default\r\n");

  /* 2. several codes in one sequence: bold ; red fg ; blue bg */
  printf("\x1b[1;31;44m" "bold red on blue" "\x1b[0m" " back to normal\r\n");

  /* 3. 256-color palette, then truecolor */
  printf("\x1b[38;5;208m" "256: orange " "\x1b[38;2;0;200;255m" "truecolor: sky"
         "\x1b[0m\r\n");

  /* 4. the setting survives a cursor move */
  printf("\x1b[35m" "AB" "\x1b[3C" "C" "\x1b[0m" "D\r\n");

  /* 5. no reset: the style leaks into everything after it */
  printf("\x1b[4m" "underlined, and...\r\n");
  printf("still underlined, nobody turned it off\r\n");
  printf("\x1b[0m"); /* now it's off */

  fflush(stdout);
  return 0;
}
```

C automatically joins string literals that sit next to each other, so `"\x1b[31m" "red "` compiles into a single string. Keeping the escape sequence and its text in separate quoted literals only makes each SGR sequence easier to spot when reading the code.

Compile and run the program:

```bash
cc -std=c11 -Wall -o s4_ex1 s4_ex1.c
./s4_ex1
```

On screen, you should see five lines demonstrating each behavior:

1. `red` in red, `green` in green, and `default` in your terminal's normal foreground color.
2. `bold red on blue` in bold red text on a blue background, followed by ` back to normal` in plain text after `ESC[0m`.
3. `256: orange` in orange and `truecolor: sky` in light blue. If your terminal does not support 24-bit truecolor, the second part may display a nearby palette color instead.
4. `AB   CD`, with `A`, `B`, and `C` drawn in magenta and `D` in your normal color. The three blank cells between `B` and `C` are not space characters. The cursor jumped over them with `ESC[3C`, and `C` still came out magenta.
5. Two underlined lines in a row. The second `printf` never asked for underline, so it appears underlined only because nothing turned the attribute off before the final `ESC[0m`.

### Inspecting line 4's raw bytes with `xxd`

You can prove that `C` received no color code of its own by piping the program's output into `xxd` and filtering for `ESC[35m` (`3335 6d`):

```bash
./s4_ex1 | xxd | grep -A1 "3335 6d"
```

That prints the exact hex bytes around line 4:

```text
00000090: 306d 0d0a 1b5b 3335 6d41 421b 5b33 4343  0m...[35mAB.[3CC
000000a0: 1b5b 306d 440d 0a1b 5b34 6d75 6e64 6572  .[0mD...[4munder
```

Reading from offset `0x94`, the stream contains `1b 5b 33 35 6d` (`ESC[35m`), then `41 42` (`AB`), then `1b 5b 33 43` (`ESC[3C`), and immediately after that `43` (`C`). There is no second SGR sequence before `C`, which proves directly from the byte stream that the cursor move left the terminal's active color untouched.

<img width="960" height="480" alt="Rendered five lines from s4_ex1.c showing single, combined, 256-color, truecolor, cursor-surviving, and leaking SGR styles, paired with xxd hex proof of line 4 showing byte 43 immediately after ESC[3C with no SGR." src="/images/notes/terminal/sgr-handwritten-xxd-proof.svg" loading="lazy" decoding="async" />

## Exercise 2: Building an SGR encoder with a cache

In the first exercise, you typed every escape sequence by hand. A real terminal renderer builds SGR sequences dynamically in C and skips them whenever the cache says the terminal already has the right colors active. The program below implements a delta SGR encoder (emitting only the fields that changed), tracks the active foreground and background in a cache, and measures how many bytes the cache saves compared with emitting SGR before every cell.

Create a file called `s4_ex2.c`:

```c
#include <stdio.h>
#include <string.h>

static int write_uint(char *buf, int v) {
  if (v <= 0) {
    buf[0] = '0';
    return 1;
  }
  char tmp[10];
  int n = 0;
  while (v > 0) {
    tmp[n++] = (char)('0' + v % 10);
    v /= 10;
  }
  for (int i = 0; i < n; i++)
    buf[i] = tmp[n - i - 1];
  return n;
}

/* fg/bg: 0..7 = black, red, green, yellow, blue, magenta, cyan, white.
 * -1 = the terminal's default color. */
struct cell {
  char ch;
  int fg, bg;
};

#define UNKNOWN 99 /* sentinel value: no real color has this value */

struct out {
  char buf[1024];
  size_t len;
  int cur_fg, cur_bg; /* SGR cache: what the terminal is using right now */
};

/* Send only the parts that differ from the cache. */
static void put_sgr(struct out *o, int fg, int bg) {
  if (fg == o->cur_fg && bg == o->cur_bg)
    return; /* already in effect: send nothing */

  char *p = o->buf + o->len;
  size_t pos = 0;
  int wrote = 0;
  p[pos++] = '\x1b';
  p[pos++] = '[';
  if (fg != o->cur_fg) {
    pos += (size_t)write_uint(p + pos, fg < 0 ? 39 : 30 + fg);
    wrote = 1;
  }
  if (bg != o->cur_bg) {
    if (wrote)
      p[pos++] = ';'; /* separator only between two codes */
    pos += (size_t)write_uint(p + pos, bg < 0 ? 49 : 40 + bg);
  }
  p[pos++] = 'm';
  o->len += pos;

  o->cur_fg = fg; /* the terminal now uses these */
  o->cur_bg = bg;
}

/* cached = 0: forget the cache before every cell, so SGR goes out every time. */
static void render(struct out *o, const struct cell *c, int n, int cached) {
  o->len = 0;
  o->cur_fg = o->cur_bg = UNKNOWN;
  for (int i = 0; i < n; i++) {
    if (!cached)
      o->cur_fg = o->cur_bg = UNKNOWN;
    put_sgr(o, c[i].fg, c[i].bg);
    o->buf[o->len++] = c[i].ch;
  }
  memcpy(o->buf + o->len, "\x1b[0m\r\n", 6); /* reset so the shell isn't colored */
  o->len += 6;
}

int main(void) {
  /* "ERROR" in white on red, the rest in default colors */
  const char *text = "ERROR: disk full";
  int n = (int)strlen(text);
  struct cell row[32];
  for (int i = 0; i < n; i++) {
    row[i].ch = text[i];
    if (i < 5) {
      row[i].fg = 7; /* white */
      row[i].bg = 1; /* red */
    } else {
      row[i].fg = -1;
      row[i].bg = -1;
    }
  }

  struct out naive, cached;
  render(&naive, row, n, 0);
  render(&cached, row, n, 1);

  fwrite(cached.buf, 1, cached.len, stdout);
  fwrite(naive.buf, 1, naive.len, stdout);
  printf("naive: %zu bytes, cached: %zu bytes\n", naive.len, cached.len);
  return 0;
}
```

The key problem `put_sgr` solves is avoiding redundant color sequences. If both `fg` and `bg` already match `o->cur_fg` and `o->cur_bg`, it returns immediately without writing a byte. Otherwise, it writes only the fields that changed, inserts `;` only when both foreground and background changed, and updates the cache. Starting `cur_fg` and `cur_bg` at `UNKNOWN` (`99`) forces the first cell to emit SGR so the terminal starts in a known color state.

### Predicting and measuring the byte savings

Before running the binary, calculate both totals by hand. Each `ESC[37;41m` and `ESC[39;49m` sequence is 8 bytes, `"ERROR: disk full"` has 16 characters, and the trailing `ESC[0m\r\n` reset adds 6 bytes. Count how many SGR sequences the naive loop emits versus the cached loop.

Compile and run the program:

```bash
cc -std=c11 -Wall -o s4_ex2 s4_ex2.c
./s4_ex2
```

You should see two visually identical lines (`ERROR` in white on red, followed by `: disk full` in default colors), followed by the byte comparison:

```text
naive: 150 bytes, cached: 38 bytes
```

| Version | SGR sequences sent | SGR bytes | Text bytes | Reset and newline | Total |
|---|---:|---:|---:|---:|---:|
| Naive (`cached = 0`) | 16 | 128 | 16 | 6 | 150 bytes |
| Cached (`cached = 1`) | 2 | 16 | 16 | 6 | 38 bytes |

The naive version forgets the cache before every cell, so it sends 16 SGR sequences (`16 * 8 = 128` bytes) plus 16 text bytes and 6 trailing bytes for 150 bytes total. The cached version sends only 2 SGR sequences, one at `E` (`ESC[37;41m`) and one at `:` (`ESC[39;49m`), bringing the total down to 38 bytes.

<img width="960" height="470" alt="Comparing naive per-cell SGR output (150 bytes, 16 SGR sequences) against cached put_sgr output (38 bytes, 2 SGR sequences) for the row ERROR: disk full." src="/images/notes/terminal/sgr-cached-vs-naive-bytes.svg" loading="lazy" decoding="async" />

Both buffers produce the exact same line on screen, yet the cached output uses roughly a quarter of the bytes (saving 112 bytes, a 74.7% reduction). That savings on a single 16-character status line shows why caching `cur_fg`, `cur_bg`, and `cur_attrs` pays off across every rendered frame.

## Exercise 3: Building a mini frame renderer with both caches

We now have both pieces of terminal state tracking: the cursor paint cache and move selector (`best_move`) from Part 3, and the SGR cache (`put_sgr`) from Exercise 2. A stateful renderer uses both caches together in one pass: for each changed run, it picks the shortest cursor move and emits SGR only when the run's colors differ from what is already active. This exercise builds that combined loop in miniature, compares it against a naive renderer that always sends full CUP and full SGR, and surfaces the exact gaps that gap merging can shrink later.

Create a file called `s4_ex3.c`. The first half reuses `write_uint`, `cup`, `cha`, `cuf`, and `best_move` from [Escape Sequence [Part 3]](/blog/terminal/04-escape-sequence-part-3/) (using the full `cup` builder so your byte totals match the table below, since using `cup_short` from Part 2 lowers them further) alongside `put_sgr` from Exercise 2. The full standalone listing is included below so you can compile and run it right away:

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
  for (int i = 0; i < n; i++)
    buf[i] = tmp[n - i - 1];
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

static size_t best_move(char *p, int cx, int cy, int x, int y,
                        const char **name) {
  if (cx == x && cy == y) {
    *name = "none";
    return 0;
  }
  size_t best = cup(p, x, y);
  *name = "CUP";
  if (cx < 0 || cy < 0 || cy != y)
    return best;
  if (x == 0) {
    p[0] = '\r';
    *name = "CR";
    return 1;
  }
  char tmp[24];
  size_t n = cha(tmp, x);
  if (n < best) {
    memcpy(p, tmp, n);
    best = n;
    *name = "CHA";
  }
  if (x > cx) {
    n = cuf(tmp, x - cx);
    if (n < best) {
      memcpy(p, tmp, n);
      best = n;
      *name = "CUF";
    }
  }
  return best;
}

#define UNKNOWN 99

/* Both caches in one place: cursor position and active colors. */
struct out {
  char buf[1024];
  size_t len;
  int cx, cy;         /* paint cache (cursor x / y) */
  int cur_fg, cur_bg; /* SGR cache   (active fg / bg) */
};

static void put_sgr(struct out *o, int fg, int bg) {
  if (fg == o->cur_fg && bg == o->cur_bg)
    return;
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
    if (wrote)
      p[pos++] = ';';
    pos += (size_t)write_uint(p + pos, (unsigned int)(bg < 0 ? 49 : 40 + bg));
  }
  p[pos++] = 'm';
  o->len += pos;
  o->cur_fg = fg;
  o->cur_bg = bg;
}

/* A run of changed cells that share one color. */
struct run {
  int x, y;
  const char *text;
  int fg, bg; /* 0..7 or -1 for default */
};

static void put_text(struct out *o, const char *s) {
  size_t n = strlen(s);
  memcpy(o->buf + o->len, s, n);
  o->len += n;
  o->cx += (int)n;
}

static void put_move(struct out *o, int smart, int x, int y) {
  const char *name;
  if (smart)
    o->len += best_move(o->buf + o->len, o->cx, o->cy, x, y, &name);
  else
    o->len += cup(o->buf + o->len, x, y);
  o->cx = x;
  o->cy = y;
}

static void put_raw(struct out *o, const char *s) {
  size_t n = strlen(s);
  memcpy(o->buf + o->len, s, n);
  o->len += n;
}

/* smart = 0: CUP for every run, full SGR for every run.
 * smart = 1: best_move + SGR cache. */
static void render(struct out *o, int smart, const struct run *r, size_t n) {
  o->len = 0;
  o->cx = o->cy = -1;
  o->cur_fg = o->cur_bg = UNKNOWN;
  put_raw(o, "\x1b[2J");

  for (size_t i = 0; i < n; i++) {
    put_move(o, smart, r[i].x, r[i].y);
    if (!smart)
      o->cur_fg = o->cur_bg = UNKNOWN; /* forget: send full SGR every time */
    put_sgr(o, r[i].fg, r[i].bg);
    put_text(o, r[i].text);
  }
  put_raw(o, "\x1b[0m"); /* reset before handing the terminal back */
  put_move(o, smart, 0, 3);
}

int main(void) {
  /* A tiny status bar:  CPU 42%   MEM 61%
   *                     OK                   */
  static const struct run runs[] = {
      {0, 0, "CPU", 6, -1},  /* cyan    */
      {4, 0, "42%", -1, -1}, /* default */
      {10, 0, "MEM", 6, -1}, /* cyan    */
      {14, 0, "61%", -1, -1},/* default */
      {0, 1, "OK", 2, -1},   /* green   */
  };
  size_t n = sizeof runs / sizeof runs[0];

  struct out naive, smart;
  render(&naive, 0, runs, n);
  render(&smart, 1, runs, n);

  if (write(STDOUT_FILENO, smart.buf, smart.len) < 0)
    return 1;
  fprintf(stderr, "naive: %zu bytes, smart: %zu bytes\n", naive.len, smart.len);
  return 0;
}
```

### Predicting and tracing the dual-cache stream

Before running the program, work through each run in order: first pick the cursor move, then check which part of SGR changed (`fg`, `bg`, both, or neither), and finally count the text bytes.

Compile and run:

```bash
cc -std=c11 -Wall -o s4_ex3 s4_ex3.c
./s4_ex3
```

On screen, you should see `CPU` and `MEM` in cyan, `42%` and `61%` in your default color, and `OK` in green on the second line, followed by:

```text
naive: 100 bytes, smart: 80 bytes
```

Here is where every byte in the smart buffer goes (the cache column shows the SGR cache right before each run):

| Run | Move chosen | SGR cache before | SGR sent | Bytes (move + SGR + text) |
|---|---|---|---|---|
| `CPU` | `ESC[1;1H` (6 CUP) | unknown | `ESC[36;49m` (8) | `6 + 8 + 3 = 17` |
| `42%` | `ESC[5G` (4 CHA) | cyan, default | `ESC[39m` (5) | `4 + 5 + 3 = 12` |
| `MEM` | `ESC[3C` (4 CUF) | default, default | `ESC[36m` (5) | `4 + 5 + 3 = 12` |
| `61%` | `ESC[1C` (4 CUF) | cyan, default | `ESC[39m` (5) | `4 + 5 + 3 = 12` |
| `OK` | `ESC[2;1H` (6 CUP) | default, default | `ESC[32m` (5) | `6 + 5 + 2 = 13` |

Adding the 4-byte screen clear (`ESC[2J`), the 4-byte reset (`ESC[0m`), and the 6-byte final park (`ESC[4;1H`) brings the smart stream to `66 + 4 + 4 + 6 = 80` bytes. Notice how `bg` stays at default after the very first run, so every later SGR drops from 8 bytes to 5 bytes, and notice those short gaps on row 1 (`ESC[5G`, `ESC[3C`, `ESC[1C`), which are the exact kind of gaps gap merging evaluates.

### Why `put_text` and `put_raw` differ

Look closely at `put_text` and `put_raw` in `s4_ex3.c`. The entire difference between them is a single line: `put_text` executes `o->cx += (int)n;` and `put_raw` does not.

| Step | `put_text` | `put_raw` |
|---|---|---|
| Measure the string | `n = strlen(s)` | `n = strlen(s)` |
| Copy bytes into buffer | `memcpy` | `memcpy` |
| Grow buffer length | `o->len += n` | `o->len += n` |
| Move the paint cache | `o->cx += (int)n` | nothing |

Text bytes draw visible cells and advance the terminal's cursor to the right, so the paint cache has to move with them. Control sequences such as `ESC[2J` and `ESC[0m` draw nothing at all, so the terminal's cursor stays put and the paint cache must stay put too.

Because `best_move` trusts `(cx, cy)` completely when calculating a relative `CUF` distance, letting `put_raw` advance `cx` corrupts later positioning. Using zero-based columns, suppose `"CPU"` fills columns `0`, `1`, and `2` so the cursor sits at `x = 3`, and `put_raw` mistakenly adds the 4 bytes of `ESC[0m` to `cx`:

| Step | Real `cx` | Cache `cx` | What happens |
|---|---:|---:|---|
| After `"CPU"` | 3 | 3 | Real cursor and cache agree |
| Emit `ESC[0m` (4 B) | 3 | 7 | Wrong: `ESC[0m` only resets colors and draws nothing |
| Move to target `x = 10` | 3 | 7 | `CUF` counts `10 - 7` and emits `ESC[3C` |
| Cursor lands | 6 | 10 | Text draws 4 cells too far to the left |

The diagram below puts both pieces together: the five-run dual-cache trace on top, and the `put_text` versus `put_raw` desync bug underneath.

<img width="960" height="500" alt="Dual-cache render trace for s4_ex3.c reducing 100 bytes to 80 bytes across five status bar runs, paired with the put_text vs put_raw cache rule and cursor desync trace when ESC[0m advances cx." src="/images/notes/terminal/sgr-dual-cache-and-put-text-vs-raw.svg" loading="lazy" decoding="async" />

Any stateful terminal renderer has to enforce that same split: never advance `cx` when writing escape sequences (moves, clears, or SGR), and only advance it when writing visible glyphs.

One subtlety to keep in mind for later: `o->cx += (int)n` assumes one byte equals one screen cell. That holds for plain ASCII like `"CPU"`, but breaks on UTF-8 text where a character like `é` takes 2 bytes for 1 cell and a wide character like `漢` takes 3 bytes for 2 cells. A full renderer therefore counts display cells rather than raw bytes.

### Which gap in `s4_ex3` can be merged?

Look back at the three gaps on row 1 of `s4_ex3.c`. Every gap cell on that cleared row holds default foreground and default background (`default, default`), so a gap can be rewritten cheaply only when the active SGR arriving at that gap is also `default, default`:

| Gap | Cells | Active SGR | Matches gap? | Jump | Rewrite |
|---|---:|---|---|---|---|
| `CPU` to `42%` | 1 | cyan, default | no | `ESC[5G` (4 B) | needs SGR changes, too expensive |
| `42%` to `MEM` | 3 | default, default | yes | `ESC[3C` (4 B) | `"   "` (3 B), saves 1 byte |
| `MEM` to `61%` | 1 | cyan, default | no | `ESC[1C` (4 B) | needs SGR changes, too expensive |

Only the 3-cell gap between `42%` and `MEM` qualifies. Rewriting three spaces costs 3 bytes instead of the 4-byte `ESC[3C`, saving 1 byte. One byte on a toy status bar looks small, yet across a full terminal screen packed with short gaps those savings add up fast. That matching-color check is the core rule behind gap merging.

## Putting it all together

SGR (`ESC[...m`) sets the colors and text attributes for everything drawn after it, and cursor movement commands leave that setting untouched. Across this four-part escape sequence series, the whole terminal output model comes down to three ideas:

1. A CSI sequence is `ESC[` plus semicolon-separated ASCII parameters plus one final byte. Its length grows with the digit count of each parameter, and omitted parameters default to `1`.
2. The paint cache picks the cursor move. `CUP` works from anywhere, while `CHA`, `CUF`, and `\r` are shorter and only safe when the cursor position is known and already on the target row.
3. SGR persists until another SGR changes it. The SGR cache emits only the fields that changed, and printable text moves the cursor while escape sequences do not.

For gap merging, the rule is now concrete: when the cursor jumps over unchanged cells, their colors do not matter. When you rewrite the gap instead, their colors matter immediately, because every rewritten cell inherits whatever SGR setting is active in the stream.

## Check yourself on paper

Try these three questions before reading the answers below the line:

1. How many bytes is `ESC[12;80H`? How many bytes is the `CHA` sequence that reaches the same column on the same row?
2. The cursor is at zero-based `(10, 4)` and the target is `(13, 4)`. Which move does `best_move` pick?
3. The active SGR is foreground red and background default. The next run wants foreground red and background blue. What does `put_sgr` send?

---

1. `ESC[12;80H` is 8 bytes (`4 + 2 + 2`: 2 for `ESC[`, 1 for `;`, 1 for `H`, plus 2 digits for `12` and 2 digits for `80`). `CHA` (`ESC[80G`) is 5 bytes (`3 + 2`).
2. Converting zero-based `(13, 4)` to one-based row `5`, column `14`: `CUP` (`ESC[5;14H`) is 7 bytes, `CHA` (`ESC[14G`) is 5 bytes, and `CUF` (`ESC[3C`, since `13 - 10 = 3`) is 4 bytes, so `CUF` wins.
3. `ESC[44m`. Only the background changed, so `put_sgr` sends only the background code.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): look for `CSI Pm m` (Character Attributes, SGR)
- [ECMA-48: Control Functions for Coded Character Sets](https://ecma-international.org/publications-and-standards/standards/ecma-48/): section 8.3.117 defining Select Graphic Rendition
