---
title: "Terminal as a state machine"
date: 2026-12-20T15:30:00Z
tag: ["terminal", "libterm", "c"]
summary: "Model a terminal as a small state machine tracking cursor position, colors, and pending wrap, decode UTF-8 and wide-character widths in C, and catch stale SGR and cursor caches with two runnable emulators."
part: 3
draft: false
---

In the [previous chapter](/blog/terminal/02-escape-sequences/), we built escape sequences to move the cursor, set SGR colors, and cut output bytes with cursor and color caches. Every optimization like that depends on one invariant: your renderer's local cache must match what the terminal actually remembers. In this chapter, we model the terminal as a state machine, parse CSI parameters, catch the `ESC[0m` stale-cache split bug with a runnable C emulator, add pending wrap and UTF-8 wide-character decoding, and prove why a cursor cache must count columns instead of bytes or cells.

<img width="1774" height="887" alt="Cozy Terminal State Machine Night Study" src="/images/notes/terminal/cozy-terminal-night-study-05.png" />

## Two rules behind every cache

A state machine holds a current state and transitions to a new state for each input it reads. Here, the input is the byte stream your program writes, and the state is what the terminal remembers between bytes.

1. The terminal tracks a small set of registers: cursor `x`, cursor `y`, foreground color `fg`, background color `bg`, and a `pending` autowrap flag. Every byte either mutates part of that state or draws a character with it.
2. A renderer's caches (`cur_x`, `cur_y`, `cur_fg`, `cur_bg`) are a local copy of those registers. Skipping moves, choosing relative `CUF` over absolute `CUP`, or omitting repeated SGR codes stays correct only while that copy matches the real terminal.

## What each input changes

Each byte or CSI command updates a narrow slice of terminal state. In the table below, `-` means unchanged:

| Input | `x` | `y` | `fg` / `bg` | `pending` | Draws? |
|---|---|---|---|---|---|
| Printable character | `x + width` (or wrap) | unchanged or `+ 1` | `-` | `1` at right edge, else `0` | yes, at `(x, y)` in `fg` / `bg` |
| `\r` | `0` | `-` | `-` | `0` | no |
| `CUP` (`ESC[r;cH`) | `c - 1` | `r - 1` | `-` | `0` | no |
| `CHA` (`ESC[cG`) | `c - 1` | `-` | `-` | `0` | no |
| `CUF` (`ESC[nC`) | `x + n` | `-` | `-` | `0` | no |
| `SGR` (`ESC[...m`) | `-` | `-` | changed | `-` | no |

Cursor moves never change colors, and SGR sequences never move the cursor or clear a pending wrap. Only printable characters both draw using the active colors and advance `x`.

<img width="960" height="430" alt="State machine flow showing how cursor moves update only x and y, SGR updates only fg and bg, and printable bytes both draw using fg and bg and advance x by 1, mirrored by a renderer cache." src="/images/notes/terminal/state-machine-input-transitions.svg" loading="lazy" decoding="async" />

## Tracing a stream on paper

Walk this stream left to right from an unknown starting state (`?`), using zero-based `(x, y)` coordinates:

```text
ESC[2;3H   ESC[31m   H   i   ESC[5G   ESC[0m   !
```

| Input | `x` | `y` | `fg` | `bg` | Screen change |
|---|---:|---:|---|---|---|
| (start) | `?` | `?` | `?` | `?` | `-` |
| `ESC[2;3H` | `2` | `1` | `?` | `?` | `-` |
| `ESC[31m` | `2` | `1` | red | `?` | `-` |
| `H` | `3` | `1` | red | `?` | `'H'` in red at `(2, 1)` |
| `i` | `4` | `1` | red | `?` | `'i'` in red at `(3, 1)` |
| `ESC[5G` | `4` | `1` | red | `?` | `-` (already at column 5) |
| `ESC[0m` | `4` | `1` | default | default | `-` |
| `!` | `5` | `1` | default | default | `'!'` in default at `(4, 1)` |

Two details matter right away. First, `ESC[5G` is a no-op because drawing `H` and `i` already left the cursor at zero-based `x = 4` (one-based column 5), so a paint cache skips that 4-byte move with `x != cur_x || y != cur_y`. Second, `ESC[0m` resets both `fg` and `bg` to default even though nothing set a background color.

<img width="960" height="460" alt="Step-by-step state evolution across a cursor move, red SGR, H, i, a skippable column move, a full color reset, and ! showing x, y, fg, and bg registers and the resulting row 1 cells." src="/images/notes/terminal/state-machine-stream-trace.svg" loading="lazy" decoding="async" />

### Predict one before coding

Trace this stream from an unknown starting state:

```text
ESC[1;1H   ESC[32m   OK   ESC[3C   ESC[39m   X
```

Where does `X` land in zero-based `(x, y)`, and in which foreground color?

---

`X` lands at `(5, 0)` in the default foreground color. `ESC[1;1H` moves to `(0, 0)`, `ESC[32m` sets green, `OK` advances the cursor to `x = 2`, `ESC[3C` moves three columns right to `x = 5`, and `ESC[39m` resets the foreground to default right before `X` draws, leaving the cursor at `(6, 0)`.

## Dispatching bytes and parsing CSI parameters

Every byte entering our emulator's `feed()` function takes one of three paths:

| Byte | Path | Effect |
|---|---|---|
| `\r` | inline branch | sets `t->x = 0` |
| `ESC [` ... | `csi()` | `H`, `G`, and `C` move `(x, y)`, while `m` calls `sgr()` |
| Anything else | `draw()` | writes the glyph and active `fg` at `(x, y)`, then advances `x` |

<img width="960" height="480" alt="Flowchart of feed() dispatching bytes to CR, CSI parameter parser and H/G/C/m handlers, or draw(), paired with a side-by-side match check of the real terminal and emulator output for OK and X." src="/images/notes/terminal/mini-emulator-feed-dispatch.svg" loading="lazy" decoding="async" />

Inside the `ESC [` branch, the loop consumes parameter bytes until it hits a CSI final byte in `0x40` to `0x7E`. Two lines do the integer parsing:

```c
if (s[i] >= '0' && s[i] <= '9') {
  if (np < 8) p[np] = p[np] * 10 + (s[i] - '0');
  have = 1;
} else if (s[i] == ';') {
  np++;
  have = 1;
}
```

ASCII digits `'0'` through `'9'` sit at consecutive codes `48` through `57`, so subtracting `'0'` recovers the numeric digit. Multiplying `p[np]` by `10` shifts prior digits left before adding the new ones digit. For `ESC[128C`, `p[0]` steps from `0` to `1`, then `12`, then `128`.

The `;` separator is never stored in `p[]`. It only increments `np` to start the next slot. After the final byte ends the loop, `if (have) np++` converts `np` from the current slot index into the parameter count. For `ESC[3;7H`, `'3'` fills `p[0]`, `';'` advances `np` to `1`, `'7'` fills `p[1]`, and `if (have) np++` yields `np = 2`. For `ESC[;6H`, the leading `';'` leaves `p[0] = 0`, puts `6` in `p[1]`, and yields `np = 2`.

### Default parameters in `csi()`

At the top of `csi()`, two lines turn missing or zero movement parameters into `1`:

```c
int a = np > 0 && p[0] > 0 ? p[0] : 1; /* missing or 0 means 1 */
int b = np > 1 && p[1] > 0 ? p[1] : 1;
```

| Sequence | `np` | `p[0]` | `p[1]` | `a` | `b` | Meaning |
|---|---:|---:|---:|---:|---:|---|
| `ESC[H` | 0 | 0 | 0 | 1 | 1 | `CUP` to `(0, 0)` |
| `ESC[10H` | 1 | 10 | 0 | 10 | 1 | `CUP` to `y = 9`, `x = 0` |
| `ESC[;6H` | 2 | 0 | 6 | 1 | 6 | `CUP` to `y = 0`, `x = 5` |
| `ESC[3;7H` | 2 | 3 | 7 | 3 | 7 | `CUP` to `y = 2`, `x = 6` |
| `ESC[0C` | 1 | 0 | 0 | 1 | 1 | `CUF` by 1 |

`CUP` and `CHA` subtract `1` because their arguments are one-based positions, while `CUF` adds `a` directly because it is a relative distance. Every move wraps its result in `clamp()` so `ESC[99C` stops at column `W - 1`. The `'m'` branch skips `a` and `b` because an omitted SGR parameter means `0` (reset), not `1`, so `ESC[m` resets both colors just like `ESC[0m`.

### Common mistakes the test table catches

Four bugs show up often in a hand-written emulator, and three stay silent on the `OK   X` stream alone:

1. Writing `t->x = clamp(a - 1, 0, W - 1)` in `case 'C':` turns relative `CUF` into absolute `CHA`.
2. Writing `else if (v >= 39)` instead of `else if (v == 39)` in `sgr()` swallows background codes `40` to `47` and `49` and resets `fg` instead.
3. Writing `p[0] > 0 ? p[1] : 1` for `b` breaks `ESC[;6H`, forcing column `1` instead of `6`.
4. Dropping the parentheses in `while (i < n && (s[i] < 0x40 || s[i] > 0x7e))` lets `&&` bind tighter than `||`, reading `s[i]` past the end when `i == n`.

## Runnable state-table emulator (`ch2_state_emulator.c`)

This program implements the state machine, prints the computed screen and color map for the `OK   X` prediction, checks nine expected final states in a table, and reproduces the `ESC[0m` stale-cache split bug from Chapter 1. Save it as `ch2_state_emulator.c`:

```c
#include <stdio.h>
#include <string.h>

#define W 20
#define H 4

/* Terminal state a renderer caches, plus a small screen buffer. */
struct term {
  int x, y;       /* cursor, 0-based */
  int fg, bg;     /* -1 means default, 0..7 means ANSI color */
  char ch[H][W];  /* character in each cell */
  int cfg[H][W];  /* foreground color each cell was drawn with */
};

static void term_init(struct term *t) {
  t->x = t->y = 0;
  t->fg = t->bg = -1;
  for (int y = 0; y < H; y++)
    for (int x = 0; x < W; x++) {
      t->ch[y][x] = ' ';
      t->cfg[y][x] = -1;
    }
}

static int clamp(int v, int lo, int hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

static void draw(struct term *t, char c) {
  if (t->x < W) {
    t->ch[t->y][t->x] = c;
    t->cfg[t->y][t->x] = t->fg;
  }
  t->x++;
}

static void sgr(struct term *t, const int *p, int np) {
  if (np == 0) {
    t->fg = t->bg = -1;
    return;
  }
  for (int i = 0; i < np; i++) {
    int v = p[i];
    if (v == 0) t->fg = t->bg = -1;
    else if (v >= 30 && v <= 37) t->fg = v - 30;
    else if (v == 39) t->fg = -1;
    else if (v >= 40 && v <= 47) t->bg = v - 40;
    else if (v == 49) t->bg = -1;
  }
}

static void csi(struct term *t, char final, const int *p, int np) {
  int a = np > 0 && p[0] > 0 ? p[0] : 1;
  int b = np > 1 && p[1] > 0 ? p[1] : 1;
  switch (final) {
  case 'H': t->y = clamp(a - 1, 0, H - 1); t->x = clamp(b - 1, 0, W - 1); break;
  case 'G': t->x = clamp(a - 1, 0, W - 1); break;
  case 'C': t->x = clamp(t->x + a, 0, W - 1); break;
  case 'm': sgr(t, p, np); break;
  }
}

static void feed(struct term *t, const char *s, size_t n) {
  size_t i = 0;
  while (i < n) {
    char c = s[i++];
    if (c == '\r') {
      t->x = 0;
    } else if (c == '\x1b' && i < n && s[i] == '[') {
      i++;
      int p[8] = {0}, np = 0, have = 0;
      while (i < n && (s[i] < 0x40 || s[i] > 0x7e)) {
        if (s[i] >= '0' && s[i] <= '9') {
          if (np < 8) p[np] = p[np] * 10 + (s[i] - '0');
          have = 1;
        } else if (s[i] == ';') {
          np++;
          have = 1;
        }
        i++;
      }
      if (have) np++;
      if (np > 8) np = 8;
      if (i < n) csi(t, s[i++], p, np);
    } else {
      draw(t, c);
    }
  }
}

static void show(const struct term *t) {
  for (int y = 0; y < H; y++) {
    printf("|");
    for (int x = 0; x < W; x++) putchar(t->ch[y][x]);
    printf("|   ");
    for (int x = 0; x < W; x++)
      putchar(t->cfg[y][x] < 0 ? '.' : '0' + t->cfg[y][x]);
    printf("\n");
  }
  printf("cursor (%d, %d)  fg %d  bg %d\n\n", t->x, t->y, t->fg, t->bg);
}

/* Reproduces the raw ESC[0m reset bug from Chapter 1. */
static int check_reset_cache(const char *label, int sync_reset) {
  struct term t;
  term_init(&t);
  const char *body = "\x1b[2;1H\x1b[32mOK";
  feed(&t, body, strlen(body));
  int cache_fg = 2, cache_bg = -1;

  const char *reset = "\x1b[0m\x1b[4;1H";
  feed(&t, reset, strlen(reset));
  if (sync_reset) {
    cache_fg = -1;
    cache_bg = -1;
  }

  int match = (t.fg == cache_fg && t.bg == cache_bg);
  printf("%-13s terminal fg %d bg %d, cache fg %d bg %d  %s\n", label, t.fg,
         t.bg, cache_fg, cache_bg, match ? "ok" : "split caught");
  return match;
}

struct tcase {
  const char *name;
  const char *stream;
  int x, y, fg, bg;
};

int main(void) {
  const char *preview = "\x1b[1;1H\x1b[32mOK\x1b[3C\x1b[39mX";
  struct term pterm;
  term_init(&pterm);
  feed(&pterm, preview, strlen(preview));
  show(&pterm);

  static const struct tcase cases[] = {
      {"CUF after text", "\x1b[1;1H\x1b[32mOK\x1b[3C\x1b[39mX", 6, 0, -1, -1},
      {"Hi stream", "\x1b[2;3H\x1b[31mHi\x1b[5G\x1b[0m!", 5, 1, -1, -1},
      {"empty row param", "\x1b[;6H", 5, 0, -1, -1},
      {"fg and bg", "\x1b[37;41m", 0, 0, 7, 1},
      {"ESC[m resets", "\x1b[31;42m\x1b[m", 0, 0, -1, -1},
      {"carriage return", "abc\r", 0, 0, -1, -1},
      {"CUF 0 means 1", "\x1b[0C", 1, 0, -1, -1},
      {"CUF stops at edge", "\x1b[99C", 19, 0, -1, -1},
      {"CHA on row 3", "\x1b[3;9H\x1b[2G", 1, 2, -1, -1},
  };
  int ncases = (int)(sizeof cases / sizeof cases[0]);
  int failed = 0;

  for (int i = 0; i < ncases; i++) {
    const struct tcase *c = &cases[i];
    struct term t;
    term_init(&t);
    feed(&t, c->stream, strlen(c->stream));

    int ok = t.x == c->x && t.y == c->y && t.fg == c->fg && t.bg == c->bg;
    if (ok) {
      printf("PASS  %s\n", c->name);
    } else {
      failed++;
      printf("FAIL  %-18s got (%d,%d) fg %d bg %d   want (%d,%d) fg %d bg %d\n",
             c->name, t.x, t.y, t.fg, t.bg, c->x, c->y, c->fg, c->bg);
    }
  }
  printf("%d of %d passed\n\n", ncases - failed, ncases);

  int stale_match = check_reset_cache("stale reset", 0);
  int synced_match = check_reset_cache("synced reset", 1);
  if (stale_match || !synced_match) failed++;
  return failed != 0;
}
```

Compile and run:

```bash
cc -std=c11 -Wall -Wextra -o ch2_state_emulator ch2_state_emulator.c && ./ch2_state_emulator
```

Output:

```text
|OK   X              |   22..................
|                    |   ....................
|                    |   ....................
|                    |   ....................
cursor (6, 0)  fg -1  bg -1

PASS  CUF after text
PASS  Hi stream
PASS  empty row param
PASS  fg and bg
PASS  ESC[m resets
PASS  carriage return
PASS  CUF 0 means 1
PASS  CUF stops at edge
PASS  CHA on row 3
9 of 9 passed

stale reset   terminal fg -1 bg -1, cache fg 2 bg -1  split caught
synced reset  terminal fg -1 bg -1, cache fg -1 bg -1  ok
```

In the color map on the right, `2` marks green (`ESC[32m`) and `.` marks default foreground (`-1`), matching the paper prediction cell for cell.

### Explaining the `ESC[0m` stale-cache split bug

In the dual-cache renderer from [Escape Sequences](/blog/terminal/02-escape-sequences/), every visible cell looked correct on a real terminal, yet feeding the emitted byte buffer back into the emulator flags a state mismatch at the end of the frame:

| Step | Terminal `fg` | Cached `cur_fg` | Status |
|---|---|---|---|
| `put_sgr` for `"OK"` | `2` (green) | `2` | match |
| `put_text` `"OK"` | `2` | `2` | match |
| `put_raw` `ESC[0m` | `-1` (default) | `2` | split here |
| `put_move` to bottom row | `-1` | `2` | still split |

`put_sgr` emits colors and updates the cache. `put_raw` only copies bytes and has no idea `ESC[0m` resets terminal state. Nothing broke visually only because the frame stopped drawing after the reset. If another green run followed, `put_sgr` would see `cur_fg == 2`, emit nothing, and print default-colored text where green was requested.

The fix is one line immediately after the raw reset:

```c
put_raw(o, "\x1b[0m");
o->cur_fg = o->cur_bg = -1; /* ESC[0m reset both to default */
```

Whenever you emit bytes that mutate terminal state, update the cache in the same place.

## Autowrap and pending wrap

Our first emulator clamped `x` at the right edge without wrapping to the next row. Real terminals use one more state bit called `pending`.

On a 5-column screen (`W = 5`), drawing `ABCDE` fills columns `0` through `4`. The cursor stays at `(4, 0)` with `pending = 1`, and wrapping happens only if another printable character arrives:

| Input after `ABCDE` | What happens | Cursor | `pending` |
|---|---|---|---|
| `X` | wraps to `(0, 1)`, draws `X`, moves right | `(1, 1)` | `0` |
| `\r` | cancels pending wrap, jumps to column `0` | `(0, 0)` | `0` |
| `ESC[3G` (`CHA`) | cancels pending wrap, moves to column `2` on row `0` | `(2, 0)` | `0` |
| `ESC[31m` (`SGR`) | changes color only, keeps pending wrap active | `(4, 0)` | `1` |

Every cursor move clears `pending`, while SGR leaves it set. That is why sending `ABCDE`, `ESC[3G`, and `XY` overwrites `C` and `D` on row `0` instead of wrapping to row `1`.

## Bytes versus screen columns

Plain ASCII hides a critical split: every character is 1 byte, 1 cell, and 1 column. Multilingual text and emoji break that assumption.

1. Bytes decide how long the output buffer is. Columns decide where the cursor ends up.
2. Wide characters, such as most Chinese, Japanese, and Korean glyphs and common emoji, occupy 2 columns and move the cursor forward by 2.

| Character | Code point | UTF-8 bytes | Bytes | Columns |
|---|---|---|---:|---:|
| `A` | `U+0041` | `41` | 1 | 1 |
| `é` | `U+00E9` | `C3 A9` | 2 | 1 |
| `好` | `U+597D` | `E5 A5 BD` | 3 | 2 |
| `😀` | `U+1F600` | `F0 9F 98 80` | 4 | 2 |

No formula converts byte length to display width. `é` is 2 bytes and 1 column, while `好` is 3 bytes and 2 columns. Terminals and renderers look up each code point's width in a `wcwidth` table.

<img width="960" height="450" alt="Comparison of UTF-8 byte length versus terminal screen columns for A, e-acute, CJK character, and emoji, plus UTF-8 lead byte bitmask decoding." src="/images/notes/terminal/bytes-vs-columns-utf8.svg" loading="lazy" decoding="async" />

Quick check on paper: `"é好A"` uses `2 + 3 + 1 = 6` bytes in the output buffer, yet occupies only `1 + 2 + 1 = 4` columns on screen.

If a renderer updates its cursor cache by counting cells (`cur_x = x + 1`) instead of columns (`cur_x = x + 2`), absolute `CUP` hides the bug. The moment the optimizer picks relative `CUF`, the screen drifts. For a wide character at `x = 10` followed by a run at `x = 12`, the cache thinks the cursor is at `11` while the terminal sits at `12`, so `ESC[1C` moves the terminal to `13` instead of `12`.

## Decoding UTF-8 with lead-byte bitmasks

UTF-8 stores each character's byte length in the high bits of its lead byte. Every continuation byte starts with `10`, carrying 6 payload bits (`x`):

| Lead byte pattern | Check | Equal to | Data mask | Length |
|---|---|---|---|---:|
| `0xxxxxxx` | `c < 0x80` | true | all of `c` | 1 |
| `110xxxxx` | `c & 0xE0` | `0xC0` | `c & 0x1F` | 2 |
| `1110xxxx` | `c & 0xF0` | `0xE0` | `c & 0x0F` | 3 |
| `11110xxx` | `c & 0xF8` | `0xF0` | `c & 0x07` | 4 |
| `10xxxxxx` | fallback | invalid lead | returns `0xFFFD` | 1 |

Each hex digit maps directly to 4 bits (`0xC = 1100`, `0xE = 1110`, `0xF = 1111`, `0x8 = 1000`, `0x7 = 0111`). For `é`, whose lead byte is `0xC3` (`1100 0011`), `0xC3 & 0xE0` gives `0xC0` (`len = 2`), and `0xC3 & 0x1F` keeps the top 5 payload bits `0x03`. For `😀` (`0xF0`, binary `1111 0000`), `(c & 0xF8) == 0xF0` matches and sets `len = 4`.

Always read bytes through `const unsigned char *`. Plain `char` is signed on most compilers, which turns `0xE5` into `-27`, making `c < 0x80` true and breaking multi-byte characters.

Tracing `好` (`E5 A5 BD`) through `*cp = (*cp << 6) | (s[i] & 0x3F)` mirrors base-10 CSI parsing in base 64:

| Byte | Bits | Payload | `*cp` after |
|---|---|---|---|
| `E5` | `1110 0101` | `0101` | `0x5` (`len = 3`) |
| `A5` | `1010 0101` | `100101` | `(0x5 << 6) \| 0x25 = 0x165` |
| `BD` | `1011 1101` | `111101` | `(0x165 << 6) \| 0x3D = 0x597D` |

When writing UTF-8 hex escapes in C string literals, split adjacent literals after the hex bytes (write `"\xc3\xa9" "AB"`, not `"\xc3\xa9AB"`). Otherwise C parses `\xa9A` as a single hex escape because `A` is a valid hex digit.

## Character width and wide-character wrapping

Once `feed()` decodes a code point with `utf8_decode()`, `width()` classifies it using a compact subset of `wcwidth` ranges:

| Code point range | Script | Columns |
|---|---|---:|
| `0x1100` to `0x115F` | Korean Hangul Jamo | 2 |
| `0x2E80` to `0xA4CF` | Chinese and Japanese | 2 |
| `0xAC00` to `0xD7A3` | Korean syllables | 2 |
| `0x1F300` to `0x1F64F` | common emoji | 2 |
| everything else | ASCII and Latin | 1 |

Two rules govern `draw()` for a character of width `w`:

1. If `t->pending || t->x + w > W`, wrap before drawing. A 2-column glyph never splits across two rows.
2. When `w == 2`, write `#` into `t->ch[t->y][t->x]` and a tail marker `>` into `t->ch[t->y][t->x + 1]`, then advance `t->x += w`. If `t->x >= W`, clamp `t->x = W - 1` and set `t->pending = 1`.

On a 5-column row (`W = 5`), those rules distinguish an exact fit from a wrap:

| Stream | `x` before `好` | `x + w > 5`? | Drawn at | `x` after | `pending` |
|---|---:|---|---|---:|---:|
| `ABC好` | `3` | `5 > 5` (no) | row `0`, cols `3` and `4` (`ABC#>`) | `4` | `1` |
| `ABCD好` | `4` | `6 > 5` (yes) | row `1`, cols `0` and `1` (`#>`) | `2` | `0` |

<img width="960" height="460" alt="Wide character wrapping at the 5-column row edge and how counting cells instead of columns causes relative CUF moves to drift one column too far right." src="/images/notes/terminal/wide-char-wrap-and-cache-drift.svg" loading="lazy" decoding="async" />

## Runnable UTF-8 and cache-drift emulator (`ch2_utf8_emulator.c`)

This self-contained emulator combines pending wrap, `utf8_decode()`, `width()`, ten state-table tests, and `try_cache()`. Colors are omitted from `term` because SGR never moves the cursor, so `csi()` simply returns on `'m'` without clearing `pending`. Save it as `ch2_utf8_emulator.c`:

```c
#include <stdio.h>
#include <string.h>

#define W 5
#define H 3

/* Terminal state tracking cursor position, pending wrap, and cells. */
typedef struct {
  int x, y;
  int pending; /* 1 means the last column was drawn, next glyph wraps */
  char ch[H][W];
} term;

static void term_init(term *t) {
  t->x = t->y = 0;
  t->pending = 0;
  memset(t->ch, ' ', sizeof t->ch);
}

static int clamp(int v, int lo, int hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/* Decode one UTF-8 character at s into *cp and return bytes consumed. */
static int utf8_decode(const unsigned char *s, size_t n, unsigned *cp) {
  unsigned c = s[0];
  int len;

  if (c < 0x80) { /* 0xxxxxxx: ASCII, 1 byte */
    *cp = c;
    return 1;
  } else if ((c & 0xE0) == 0xC0) { /* 110xxxxx: 2 bytes */
    len = 2;
    *cp = c & 0x1F;
  } else if ((c & 0xF0) == 0xE0) { /* 1110xxxx: 3 bytes */
    len = 3;
    *cp = c & 0x0F;
  } else if ((c & 0xF8) == 0xF0) { /* 11110xxx: 4 bytes */
    len = 4;
    *cp = c & 0x07;
  } else { /* not a lead byte, emit replacement character */
    *cp = 0xFFFD;
    return 1;
  }

  if ((size_t)len > n) { /* stream ended mid-character */
    *cp = 0xFFFD;
    return (int)n;
  }

  for (int i = 1; i < len; i++)
    *cp = (*cp << 6) | (s[i] & 0x3F);
  return len;
}

/* Compact subset of wcwidth returning 1 or 2 columns. */
static int width(unsigned cp) {
  if ((cp >= 0x1100 && cp <= 0x115F) || /* Korean letters */
      (cp >= 0x2E80 && cp <= 0xA4CF) || /* Chinese and Japanese */
      (cp >= 0xAC00 && cp <= 0xD7A3) || /* Korean syllables */
      (cp >= 0x1F300 && cp <= 0x1F64F)) /* common emoji */
    return 2;
  return 1;
}

static void draw(term *t, char c, int w) {
  if (t->pending || t->x + w > W) {
    t->x = 0;
    if (t->y < H - 1)
      t->y++;
    t->pending = 0;
  }

  t->ch[t->y][t->x] = c;
  if (w == 2)
    t->ch[t->y][t->x + 1] = '>';

  t->x += w;
  if (t->x >= W) {
    t->x = W - 1;
    t->pending = 1;
  }
}

static void csi(term *t, char final, const int *p, int np) {
  int a = np > 0 && p[0] > 0 ? p[0] : 1;
  int b = np > 1 && p[1] > 0 ? p[1] : 1;

  if (final == 'm') /* SGR leaves cursor and pending wrap unchanged */
    return;

  t->pending = 0;
  switch (final) {
  case 'H':
    t->y = clamp(a - 1, 0, H - 1);
    t->x = clamp(b - 1, 0, W - 1);
    break;
  case 'G':
    t->x = clamp(a - 1, 0, W - 1);
    break;
  case 'C':
    t->x = clamp(t->x + a, 0, W - 1);
    break;
  }
}

static void feed(term *t, const char *s, size_t n) {
  size_t i = 0;
  while (i < n) {
    if (s[i] == '\r') {
      t->x = 0;
      t->pending = 0;
      i++;
    } else if (s[i] == '\x1b' && i + 1 < n && s[i + 1] == '[') {
      int p[8] = {0}, np = 0, have = 0;
      i += 2;
      while (i < n && (s[i] < 0x40 || s[i] > 0x7e)) {
        if (s[i] >= '0' && s[i] <= '9') {
          if (np < 8)
            p[np] = p[np] * 10 + (s[i] - '0');
          have = 1;
        } else if (s[i] == ';') {
          np++;
          have = 1;
        }
        i++;
      }
      if (have)
        np++;
      if (np > 8)
        np = 8;
      if (i < n)
        csi(t, s[i++], p, np);
    } else {
      unsigned cp;
      i += (size_t)utf8_decode((const unsigned char *)s + i, n - i, &cp);
      draw(t, cp < 0x80 ? (char)cp : '#', width(cp));
    }
  }
}

typedef struct {
  const char *name;
  const char *stream;
  const char *row0, *row1;
  int x, y, pending;
} tcase;

/* Draw a wide character, move to column 3, and draw X.
 * cache_x is the renderer's believed cursor column, or -1 if unknown. */
static void try_cache(const char *name, int cache_x) {
  const int target = 3;
  char s[32];
  int n;

  if (cache_x < 0)
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dGX", target + 1);
  else
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dCX", target - cache_x);

  term t;
  term_init(&t);
  feed(&t, s, (size_t)n);
  printf("%-14s |%.5s|  %s\n", name, t.ch[0],
         t.ch[0][target] == 'X' ? "ok" : "WRONG");
}

int main(void) {
  static const tcase cases[] = {
      {"fill the row", "ABCDE", "ABCDE", "     ", 4, 0, 1},
      {"one more char", "ABCDEX", "ABCDE", "X    ", 1, 1, 0},
      {"CR cancels", "ABCDE\rX", "XBCDE", "     ", 1, 0, 0},
      {"CUP cancels", "ABCDE\x1b[2;1HX", "ABCDE", "X    ", 1, 1, 0},
      {"SGR keeps it", "ABCDE\x1b[31mX", "ABCDE", "X    ", 1, 1, 0},
      {"2-byte char", "\xc3\xa9" "AB", "#AB  ", "     ", 3, 0, 0},
      {"3-byte wide", "\xe5\xa5\xbd" "AB", "#>AB ", "     ", 4, 0, 0},
      {"4-byte wide", "\xf0\x9f\x98\x80" "A", "#>A  ", "     ", 3, 0, 0},
      {"wide fills row", "ABC" "\xe5\xa5\xbd", "ABC#>", "     ", 4, 0, 1},
      {"wide no room", "ABCD" "\xe5\xa5\xbd", "ABCD ", "#>   ", 2, 1, 0},
  };
  int ncases = (int)(sizeof cases / sizeof cases[0]);
  int failed = 0;

  for (int i = 0; i < ncases; i++) {
    const tcase *c = &cases[i];
    term t;
    term_init(&t);
    feed(&t, c->stream, strlen(c->stream));

    int ok = memcmp(t.ch[0], c->row0, W) == 0 &&
             memcmp(t.ch[1], c->row1, W) == 0 && t.x == c->x && t.y == c->y &&
             t.pending == c->pending;
    if (!ok)
      failed++;
    printf("%s  %-14s |%.5s|%.5s|  cursor (%d,%d) pending %d\n",
           ok ? "PASS" : "FAIL", c->name, t.ch[0], t.ch[1], t.x, t.y,
           t.pending);
  }
  printf("%d of %d passed\n\n", ncases - failed, ncases);

  try_cache("count cells", 1);
  try_cache("count columns", 2);
  try_cache("forget", -1);
  return failed != 0;
}
```

Compile and run:

```bash
cc -std=c11 -Wall -Wextra -o ch2_utf8_emulator ch2_utf8_emulator.c && ./ch2_utf8_emulator
```

Output:

```text
PASS  fill the row   |ABCDE|     |  cursor (4,0) pending 1
PASS  one more char  |ABCDE|X    |  cursor (1,1) pending 0
PASS  CR cancels     |XBCDE|     |  cursor (1,0) pending 0
PASS  CUP cancels    |ABCDE|X    |  cursor (1,1) pending 0
PASS  SGR keeps it   |ABCDE|X    |  cursor (1,1) pending 0
PASS  2-byte char    |#AB  |     |  cursor (3,0) pending 0
PASS  3-byte wide    |#>AB |     |  cursor (4,0) pending 0
PASS  4-byte wide    |#>A  |     |  cursor (3,0) pending 0
PASS  wide fills row |ABC#>|     |  cursor (4,0) pending 1
PASS  wide no room   |ABCD |#>   |  cursor (2,1) pending 0
10 of 10 passed

count cells    |#>  X|  WRONG
count columns  |#> X |  ok
forget         |#> X |  ok
```

In `try_cache()`, the real cursor sits at column `2` after drawing `好`. Counting cells (`cache_x = 1`) emits relative `ESC[2C`, moving from `2` to `4` and printing `WRONG`. Counting columns (`cache_x = 2`) emits `ESC[1C` and lands at `3`, while forgetting the cache (`-1`) emits absolute `ESC[4G` (`CHA`), which works from any column on the row.

## Paper check: `ABC好 ESC[31m D`

Trace this stream on a 5-column, 3-row screen starting at `(0, 0)` (spaces are visual separators only):

```text
ABC   好   ESC[31m   D
```

Where does `D` appear, and what is the cursor state afterwards?

---

| After | Cursor `(x, y)` | `pending` | What happened |
|---|---|---:|---|
| `ABC` | `(3, 0)` | `0` | draws `ABC` in columns `0`, `1`, and `2` |
| `好` | `(4, 0)` | `1` | fits exactly in columns `3` and `4`, sets pending wrap |
| `ESC[31m` | `(4, 0)` | `1` | sets foreground red, keeps pending wrap intact |
| `D` | `(1, 1)` | `0` | wraps to `(0, 1)`, draws red `D`, moves right |

`D` appears at `(0, 1)` in red, and the cursor finishes at `(1, 1)` with `pending = 0`.

## Putting it all together

Every byte sent to a terminal updates a small state machine: cursor moves touch `(x, y)` and clear `pending`, SGR codes touch `(fg, bg)` alone, and printable characters decode from UTF-8 into code points whose display widths advance `x` by columns rather than bytes. Keeping a renderer's cache synchronized on every reset and counting columns instead of bytes or cells is what makes relative cursor and SGR optimizations safe on real multilingual terminals.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): CSI cursor movement (`CUP`, `CHA`, `CUF`) and `CSI Pm m` (SGR)
- [VT100.net DEC ANSI Parser](https://vt100.net/emu/dec_ansi_parser): Paul Williams's state diagram for terminal escape sequence parsing
- [RFC 3629: UTF-8, a transformation format of ISO 10646](https://datatracker.ietf.org/doc/html/rfc3629): bit layouts for UTF-8 lead and continuation bytes
- [Unicode Standard Annex #11: East Asian Width](https://www.unicode.org/reports/tr11/): how Unicode classifies narrow and wide characters for fixed-width grids
- [POSIX `wcwidth(3)`](https://pubs.opengroup.org/onlinepubs/9699919799/functions/wcwidth.html): the standard C interface for querying column width
