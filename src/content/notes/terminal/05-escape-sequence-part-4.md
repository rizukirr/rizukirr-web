---
title: "Escape Sequence [Part 4]"
date: 2026-12-01
tag: ["terminal", "libterm", "c"]
summary: "How SGR color codes (ESC[...m) work, why color state persists across cursor moves and gates gap merging, and how libterm avoids redundant SGR with spans and a color cache."
part: 5
draft: true
---

In the previous part, we tracked the terminal's cursor position so we could pick the shortest movement command among CUP, CHA, and CUF, and we saw a preview of gap merging where rewriting untouched cells between two changes can sometimes beat jumping over them. Rewriting untouched cells is only safe when the colors and text attributes currently active on the terminal match what those cells should display. In this part, we look at SGR color codes (`ESC[...m`), trace how SGR state persists across cursor moves, measure why color mismatches can make gap merging far more expensive than a cursor jump, and walk through how [libterm](https://github.com/rizukirr/libterm) avoids sending redundant SGR sequences using spans and a second terminal state cache.

<img width="1774" height="887" alt="Cozy Escape Sequence Night Study" src="/images/notes/terminal/cozy-terminal-night-study-04.png" />

## Three rules to keep in mind

Before reading any C code, it helps to hold onto the mental model of how colors travel through the terminal byte stream. Most of `libterm`'s color code exists to avoid emitting SGR, and that logic only makes sense once SGR state is clear.

1. SGR is a persistent drawing setting, not a property attached to a single cell. Sending `ESC[31m` does not color anything by itself. It tells the terminal to draw in red from this point onward, so every character that arrives after it comes out red until another SGR changes the setting.
2. Cursor moves do not change the SGR state. After moving the cursor anywhere on screen, the next character is still drawn in whatever foreground, background, and attributes were last set.
3. `libterm` keeps a record of the last colors it sent in `lt__g.cur_fg`, `cur_bg`, and `cur_attrs`, and it only emits SGR when a cell needs something different. This is the second terminal state cache, sitting right beside the cursor position cache.

| Term | Meaning |
|---|---|
| SGR (Select Graphic Rendition) | The CSI sequence `ESC[ params m`, using the same CSI shape from Part 2 with final byte `m` |
| Foreground (`fg`) | The color of the character glyph itself |
| Background (`bg`) | The color of the cell behind the character |
| Attribute | A text style flag such as bold, dim, italic, underline, reverse, or strike |
| Default color | Whatever foreground or background color the user's terminal theme defines, rather than a fixed color like black |
| SGR cache | The fields `cur_fg`, `cur_bg`, and `cur_attrs` in `lt__g` that record the active colors on the terminal right now |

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

You can combine several codes in one sequence by separating them with semicolons. The terminal applies each parameter from left to right. For example, `ESC[1;31;44m` turns bold on (`1`), sets the foreground to red (`31`), and sets the background to blue (`44`), so every character printed afterward appears as bold red text on a blue background.

Different color modes carry very different byte costs. All three of these sequences set a red foreground:

| Sequence | Bytes | Color mode |
|---|---:|---|
| `ESC[31m` | 5 | 8-color ANSI |
| `ESC[38;5;196m` | 11 | 256-color palette |
| `ESC[38;2;255;0;0m` | 17 | 24-bit truecolor RGB |

<img width="960" height="440" alt="Breakdown of SGR sequence ESC[1;31;44m applied left to right and byte cost comparison of 8-color (5 bytes), 256-color (11 bytes), and truecolor (17 bytes) red foreground codes." src="/images/notes/terminal/sgr-sequence-and-color-costs.svg" loading="lazy" decoding="async" />

In truecolor mode, a single foreground change costs 17 bytes. Compare that with a relative cursor move like `ESC[3C` at 4 bytes: one truecolor switch costs more than three cursor moves combined. That ratio matters directly when deciding whether to merge a gap or jump over it.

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

## How libterm avoids sending SGR

In `libterm`, `lt__render_run` (`src/shared/sgr.c:253`) renders one contiguous run of changed cells. Rather than emitting SGR before every cell, it splits the run into spans: back-to-back cells that share the exact same foreground, background, and attributes. It emits SGR only at the start of a span, and only when that span differs from the cached terminal state.

Here is the core loop stripped down to its essential steps:

```c
while (i < count) {
  span_fg    = cells[i].fg & (LT__COLOR_MASK | LT_HI_BLACK);
  span_bg    = cells[i].bg & (LT__COLOR_MASK | LT_HI_BLACK);
  span_attrs = cells[i].fg & LT__ATTR_MASK;     /* attrs live in the top bits of fg */

  if (span_fg != lt__g.cur_fg || span_bg != lt__g.cur_bg ||
      span_attrs != lt__g.cur_attrs) {          /* (1) differs from the cache? */
    lt__emit_sgr(span_fg, span_bg, span_attrs); /* (2) send SGR */
    lt__g.cur_fg = span_fg;                     /* (3) update the cache */
    lt__g.cur_bg = span_bg;
    lt__g.cur_attrs = span_attrs;
  }

  j = i + 1;                                    /* (4) extend the span while colors match */
  while (j < count && /* same fg, bg, attrs as cells[i] */)
    j++;

  /* (5) write the characters of cells[i..j-1], no SGR between them */
  i = j;
}
```

Notice how `cells[i].fg` packs the attribute flags into its top bits (`LT__ATTR_MASK`) while the color bits are masked out with `LT__COLOR_MASK | LT_HI_BLACK`. Separating them lets the loop compare `span_fg`, `span_bg`, and `span_attrs` cleanly against the three cached fields in `lt__g`.

Trace that loop with concrete values. Take a 4-cell run `R R B B`, where `R` is red on default, `B` is blue on default, and the cache already holds `cur_fg = red`:

| Pass | `i` | Span | (1) Cache match? | (2) Sends | Cache after | (5) Writes |
|---:|---:|---|---|---|---|---|
| 1 | 0 | cells 0-1 | `red == red`, yes | nothing | red | `R R` |
| 2 | 2 | cells 2-3 | `blue != red`, no | `ESC[34m` (5 B) | blue | `B B` |

The emitted stream is `R R ESC[34m B B`: just one SGR sequence for all four cells.

<img width="960" height="480" alt="Trace of lt__render_run splitting R R B B into Span 1 (cache hit, no SGR) and Span 2 (cache miss, emits ESC[34m), alongside lt__emit_sgr delta and reset rules and the 0xFFFFFFFF unknown cache sentinel." src="/images/notes/terminal/libterm-sgr-span-cache.svg" loading="lazy" decoding="async" />

### Delta emission inside `lt__emit_sgr`

Inside `lt__emit_sgr` (`sgr.c:97`), `libterm` trims bytes one step further by emitting only the fields that actually changed. If only the foreground changed from red to blue while the background and attributes stayed identical, it sends `ESC[34m` rather than re-sending the foreground, background, and every attribute.

There is one deliberate exception: when an attribute turns off (for example, switching from bold back to non-bold), `lt__emit_sgr` emits `0` (reset) first and then sets the desired foreground, background, and remaining attributes again. Resetting first is simpler and less error-prone than tracking the separate "off" code for every individual attribute (`22`, `23`, `24`, `27`, `29`).

### The `0xFFFFFFFF` unknown sentinel

After `lt_invalidate` or `lt__present_abort`, `libterm` cannot assume anything about what colors the terminal currently has loaded. It sets `cur_fg`, `cur_bg`, and `cur_attrs` to `0xFFFFFFFF`, a sentinel value that no valid color or attribute mask can match. That guarantees the very first span fails the cache comparison in step (1) and emits a clean SGR sequence. It is the exact same invalidation pattern as setting `cur_x = -1` for the cursor position cache in the previous part.

## Writing SGR by hand and watching it stay in effect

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

## Building an SGR encoder with a cache

In the first exercise, you typed every escape sequence by hand. Real terminal libraries build SGR sequences dynamically in C and skip them whenever the cache says the terminal already has the right colors active. The program below builds SGR the same way `lt__emit_sgr` does (emitting only the fields that changed), tracks the active foreground and background in a cache, and measures how many bytes the cache saves compared with emitting SGR before every cell.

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

#define UNKNOWN 99 /* like 0xFFFFFFFF in lt__g: no real color has this value */

struct out {
  char buf[1024];
  size_t len;
  int cur_fg, cur_bg; /* SGR cache: what the terminal is using right now */
};

/* Like lt__emit_sgr: send only the parts that differ from the cache. */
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

Notice how `put_sgr` mirrors `lt__emit_sgr`. If both `fg` and `bg` already match `o->cur_fg` and `o->cur_bg`, it returns immediately without writing a byte. Otherwise, it writes only the changed fields, inserts `;` only when both foreground and background changed, and updates the cache. Setting `cur_fg` and `cur_bg` to `UNKNOWN` (`99`) at the start of `render` plays the exact same role as `0xFFFFFFFF` in `lt__g`, guaranteeing that the first cell always emits SGR.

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

Both buffers produce the exact same line on screen, yet the cached output uses roughly a quarter of the bytes (saving 112 bytes, a 74.7% reduction). That savings on a single 16-character status line is why `libterm` maintains `cur_fg`, `cur_bg`, and `cur_attrs` across every frame.

## Challenge yourself

Work through these three short checks before moving on to gap merging in detail:

1. Repeat the `a . . . b` comparison from above, except `a` and `b` use truecolor red (`ESC[38;2;255;0;0m`, 17 bytes) while the three dots use default foreground (`ESC[39m`, 5 bytes). How many total bytes does Option B spend on the gap compared to `ESC[3C` (4 bytes)?
2. Trace `lt__render_run` on the same 4-cell run `R R B B`, but assume `lt_invalidate` just ran so `cur_fg = 0xFFFFFFFF`. What exact bytes does the loop emit now?
3. Suppose `cur_fg = red`, `cur_bg = blue`, and `cur_attrs = bold`. The next span wants plain red on blue (`cur_attrs = 0`). Using the exception inside `lt__emit_sgr`, what sequence does `libterm` send?

## Putting it all together

SGR (`ESC[...m`) sets the colors and text attributes for everything drawn after it, and cursor movement commands leave that setting untouched. To keep output compact, `libterm` maintains a second state cache (`cur_fg`, `cur_bg`, `cur_attrs`), groups identically styled cells into spans in `lt__render_run`, emits only changed fields in `lt__emit_sgr`, and resets the cache to `0xFFFFFFFF` whenever terminal state becomes unknown.

For gap merging, the rule is now concrete: when the cursor jumps over unchanged cells, their colors do not matter. When you rewrite the gap instead, their colors matter immediately, because every rewritten cell inherits whatever SGR setting is active in the stream. Keep the stream timeline diagram in mind as we bring cursor moves and SGR together in the next part.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): look for `CSI Pm m` (Character Attributes, SGR)
- [ECMA-48: Control Functions for Coded Character Sets](https://ecma-international.org/publications-and-standards/standards/ecma-48/): section 8.3.117 defining Select Graphic Rendition
