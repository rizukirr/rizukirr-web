---
title: "Terminal as state machine"
date: 2026-12-13
tag: ["terminal", "libterm", "c"]
summary: "Model a terminal as a small state machine tracking cursor position and active colors, build a 60-line C emulator, test it against a state table, and use it to catch a hidden cache bug in Part 4's renderer."
part: 6
draft: false
---

In the [previous part](/blog/terminal/05-escape-sequence-part-4/), we learned how SGR color codes work, why color state carries straight through cursor moves, and how a renderer pairs a cursor cache with a color cache to cut output bytes. Now we step back and look at the terminal itself as a small state machine. Every optimization in terminal rendering depends on your program's local cache matching what the terminal actually remembers. In this part, we map out which inputs change which parts of terminal state, trace a stream step by step, build a 60-line C emulator to check our model against a real terminal, verify it with a table of expected states, and feed Part 4's dual-cache renderer through it to catch a real cache bug that visual inspection misses.

<img width="1774" height="887" alt="Cozy Terminal State Machine Night Study" src="/images/notes/terminal/cozy-terminal-night-study-05.png" />

## Two rules behind every cache

A state machine is anything that holds a current state and moves to a new state for each input it receives. Here, the input is the byte stream your program writes, and the state is what the terminal remembers between bytes.

1. The terminal holds a small piece of state, mainly cursor `x`, cursor `y`, foreground color `fg`, and background color `bg`. Every byte you send either changes part of that state or draws a character using it.
2. A renderer's caches (`cur_x`, `cur_y`, `cur_fg`, `cur_bg`) are a copy of that state kept inside your own program. Every optimization (skipping redundant moves, picking `CUF` over `CUP`, or omitting repeated SGR) only stays accurate while that copy matches the real terminal.

## What each input changes

Each kind of byte or CSI command touches a narrow slice of the terminal's state. In the table below, `-` means that part of the state stays unchanged:

| Input | `x` | `y` | `fg` / `bg` | Draws? |
|---|---|---|---|---|
| Printable byte | `x + 1` | `-` | `-` | yes, at `(x, y)` in `fg` / `bg` |
| `\r` | `0` | `-` | `-` | no |
| `CUP` (`ESC[r;cH`) | `c - 1` | `r - 1` | `-` | no |
| `CHA` (`ESC[cG`) | `c - 1` | `-` | `-` | no |
| `CUF` (`ESC[nC`) | `x + n` | `-` | `-` | no |
| `SGR` (`ESC[...m`) | `-` | `-` | changed | no |

Notice the clean separation: cursor moves never change colors, and SGR sequences never move the cursor. Only printable bytes do both jobs at once, drawing a glyph using the current colors and advancing `x` by one column.

<img width="960" height="430" alt="State machine flow showing how cursor moves update only x and y, SGR updates only fg and bg, and printable bytes both draw using fg and bg and advance x by 1, mirrored by a renderer cache." src="/images/notes/terminal/state-machine-input-transitions.svg" loading="lazy" decoding="async" />

## Tracing one stream step by step

Walk through this stream from left to right starting from an unknown terminal state (`?`), using zero-based `(x, y)` coordinates:

```text
ESC[2;3H   ESC[31m   H   i   ESC[5G   ESC[0m   !
```

Each row shows the terminal's state right after processing that input:

| Input | `x` | `y` | `fg` | `bg` | Screen change |
|---|---:|---:|---|---|---|
| (start) | `?` | `?` | `?` | `?` | `-` |
| `ESC[2;3H` | `2` | `1` | `?` | `?` | `-` |
| `ESC[31m` | `2` | `1` | red | `?` | `-` |
| `H` | `3` | `1` | red | `?` | `'H'` in red at `(2, 1)` |
| `i` | `4` | `1` | red | `?` | `'i'` in red at `(3, 1)` |
| `ESC[5G` | `4` | `1` | red | `?` | `-` (already at column 5, nothing changes) |
| `ESC[0m` | `4` | `1` | default | default | `-` |
| `!` | `5` | `1` | default | default | `'!'` in default at `(4, 1)` |

Two details stand out right away:

- `ESC[5G` did nothing at all, because drawing `H` and `i` had already left the cursor at zero-based `x = 4` (one-based column 5). A paint cache catches this exact case with a simple `x != cur_x || y != cur_y` guard and drops the 4-byte move completely.
- `ESC[0m` reset `bg` to default as well, even though nothing in the stream had set a background color. Reset updates the entire color state at once.

<img width="960" height="460" alt="Step-by-step state evolution across ESC[2;3H, ESC[31m, H, i, ESC[5G, ESC[0m, and ! showing x, y, fg, bg registers, the skippable ESC[5G no-op, the full ESC[0m reset, and the resulting row 1 cells." src="/images/notes/terminal/state-machine-stream-trace.svg" loading="lazy" decoding="async" />

### Predict one on paper first

Before writing code, trace this stream from an unknown starting state:

```text
ESC[1;1H   ESC[32m   OK   ESC[3C   ESC[39m   X
```

Where is `X` drawn in zero-based `(x, y)`, and in which foreground color?

---

`X` lands at `(5, 0)` in the default foreground color:

1. `ESC[1;1H` places the cursor at `(0, 0)`, and `ESC[32m` sets the foreground to green.
2. `OK` draws at `x = 0` and `x = 1`, advancing the cursor to `x = 2`.
3. `ESC[3C` moves three columns right to `x = 5` while keeping `y = 0`.
4. `ESC[39m` restores the foreground to default right before `X` draws at `(5, 0)`, leaving the cursor at `(6, 0)`.

## Exercise 1: A tiny terminal emulator in C

Now we turn the transition table above into runnable C code. Having a tiny reference emulator lets you feed any byte stream through your mental model and check whether it agrees with what your real terminal draws.

The program below sends the exact stream from the prediction above twice: first straight to your real terminal, and then through a 60-line state machine that prints both the screen grid and the foreground color map it computed. If both match, your model of the terminal is right.

Create a file called `c2_s1_ex1.c`:

```c
#include <stdio.h>
#include <string.h>

#define W 20
#define H 4

/* The terminal state a renderer caches, plus a screen buffer. */
struct term {
  int x, y;       /* cursor, 0-based */
  int fg, bg;     /* -1 = default, 0..7 = color */
  char ch[H][W];  /* what is drawn in each cell */
  int cfg[H][W];  /* the fg each cell was drawn with */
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

/* A printable byte: draw it with the current colors, then move right. */
static void draw(struct term *t, char c) {
  if (t->x < W) { /* past the right edge: skip for now */
    t->ch[t->y][t->x] = c;
    t->cfg[t->y][t->x] = t->fg;
  }
  t->x++;
}

static void sgr(struct term *t, const int *p, int np) {
  if (np == 0) { /* ESC[m means ESC[0m */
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

/* One complete CSI sequence: run what the final byte asks for. */
static void csi(struct term *t, char final, const int *p, int np) {
  int a = np > 0 && p[0] > 0 ? p[0] : 1; /* missing or 0 means 1 */
  int b = np > 1 && p[1] > 0 ? p[1] : 1;
  switch (final) {
  case 'H': t->y = clamp(a - 1, 0, H - 1); t->x = clamp(b - 1, 0, W - 1); break;
  case 'G': t->x = clamp(a - 1, 0, W - 1); break;
  case 'C': t->x = clamp(t->x + a, 0, W - 1); break;
  case 'm': sgr(t, p, np); break;
  }
}

/* Feed a byte stream through the state machine. */
static void feed(struct term *t, const char *s, size_t n) {
  size_t i = 0;
  while (i < n) {
    char c = s[i++];
    if (c == '\r') {
      t->x = 0;
    } else if (c == '\x1b' && i < n && s[i] == '[') {
      i++; /* skip '[' */
      int p[8] = {0}, np = 0, have = 0;
      while (i < n && (s[i] < 0x40 || s[i] > 0x7e)) { /* until the final byte */
        if (s[i] >= '0' && s[i] <= '9') {
          if (np < 8) p[np] = p[np] * 10 + (s[i] - '0');
          have = 1;
        } else if (s[i] == ';') {
          np++;
          have = 1;
        }
        i++;
      }
      if (have) np++; /* count the last parameter */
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
    for (int x = 0; x < W; x++) /* '.' default fg, digit = color */
      putchar(t->cfg[y][x] < 0 ? '.' : '0' + t->cfg[y][x]);
    printf("\n");
  }
  printf("cursor (%d, %d)  fg %d  bg %d\n", t->x, t->y, t->fg, t->bg);
}

int main(void) {
  const char *stream = "\x1b[1;1H\x1b[32mOK\x1b[3C\x1b[39mX";

  /* 1. The real terminal. */
  printf("\x1b[2J");
  fputs(stream, stdout);
  printf("\x1b[0m\x1b[3;1H");

  /* 2. Our model of it. */
  struct term t;
  term_init(&t);
  feed(&t, stream, strlen(stream));
  show(&t);
  return 0;
}
```

### How `feed()` routes each byte

Every byte in the stream enters `feed()` and follows one of three paths:

| Byte | Goes to | What changes |
|---|---|---|
| `\r` | inline branch | `t->x = 0` |
| `ESC [` ... | `csi()` | `H`, `G`, and `C` move `(x, y)`, while `m` calls `sgr()` for colors |
| Anything else | `draw()` | writes the glyph and current `fg` into `(x, y)`, then advances `x + 1` |

Inside the `ESC [` branch, the loop reads digits and semicolons until it hits a final byte in the CSI final range `0x40` to `0x7E`, then hands the parsed parameter array to `csi()`. We unpack that parser loop and `csi()` right after running the program.

<img width="960" height="480" alt="Flowchart of feed() dispatching bytes to CR, CSI parameter parser and H/G/C/m handlers, or draw(), paired with a side-by-side match check of the real terminal and emulator output for OK and X." src="/images/notes/terminal/mini-emulator-feed-dispatch.svg" loading="lazy" decoding="async" />

Compile and run the program:

```bash
cc -std=c11 -Wall -o c2_s1_ex1 c2_s1_ex1.c
./c2_s1_ex1
```

On row 1, your real terminal draws a green `OK`, three blank cells, and a plain `X`. Starting at row 3, the emulator prints its computed buffer alongside its color map:

```text
|OK   X              |   22..................
|                    |   ....................
|                    |   ....................
|                    |   ....................
cursor (6, 0)  fg -1  bg -1
```

In the right-hand map, `2` means green (color index `2`, corresponding to `ESC[32m`) and `.` means default foreground (`-1`). The emulator matches the real terminal cell for cell: `OK` sits in green at `x = 0` and `x = 1`, `X` lands at `x = 5` in default foreground, and the cursor finishes at `(6, 0)`.

### Parsing CSI digits and semicolons

Two lines inside `feed()` do the real work of turning raw ASCII bytes inside `ESC[...` into integer parameters:

```c
if (s[i] >= '0' && s[i] <= '9') {
  if (np < 8) p[np] = p[np] * 10 + (s[i] - '0');
  have = 1;
} else if (s[i] == ';') {
  np++;
  have = 1;
}
```

The digit line is `write_uint` (our integer-to-ASCII helper from earlier parts) run backwards. In ASCII, the digit characters `'0'` through `'9'` occupy consecutive codes `48` through `57`:

| Character | `'0'` | `'1'` | `'2'` | `'3'` | `'4'` | `'5'` | `'6'` | `'7'` | `'8'` | `'9'` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ASCII code | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 |

Subtracting `'0'` (`48`) recovers the digit's numeric value (`'7' - '0'` is `55 - 48 = 7`, the exact inverse of `'0' + digit` in `write_uint`). Multiplying `p[np]` by `10` shifts existing digits one place to the left so the new digit drops into the ones place. Tracing `"128"` from `ESC[128C` starting at `p = 0`:

| Character | `digit = ch - '0'` | `p * 10` | `+ digit` | `p` after |
|---|---:|---:|---:|---:|
| `'1'` | 1 | 0 | `+ 1` | 1 |
| `'2'` | 2 | 10 | `+ 2` | 12 |
| `'8'` | 8 | 120 | `+ 8` | 128 |

Because `write_uint` pulls digits from the right end with `% 10` and `/ 10`, it has to reverse the result afterward. `feed()` reads digits left to right with `* 10` and `+ digit`, so they land in the right order immediately with no second loop.

Notice that `;` never gets stored in `p[]`. The array only holds numbers, and `;` is purely a separator that advances `np` to the next slot (storing `';'` would put ASCII `59` into `p[1]` and jump the cursor to column 59). Here is `ESC[3;7H` byte by byte after skipping `ESC` and `[`:

| Byte | Branch in `feed()` | `p[0]` | `p[1]` | `np` | Meaning |
|---|---|---:|---:|---:|---|
| (start) | | 0 | 0 | 0 | filling slot 0 |
| `'3'` | digit: `p[np] = p[np] * 10 + 3` | 3 | 0 | 0 | slot 0 is now 3 |
| `';'` | separator: `np++` | 3 | 0 | 1 | slot 0 is done, now filling slot 1 |
| `'7'` | digit: `p[np] = p[np] * 10 + 7` | 3 | 7 | 1 | slot 1 is now 7 |
| `'H'` | final byte: loop stops | 3 | 7 | 1 | |
| | `if (have) np++` | 3 | 7 | 2 | count the last slot |

While the loop runs, `np` is the index of the slot currently being filled. Once the final byte stops the loop, `if (have) np++` turns that index into the parameter count (`2` for `ESC[3;7H`). That also explains `ESC[;6H`: the very first byte is `';'`, so slot `0` finishes without seeing any digits and keeps its initial value `0`, leaving `p[0] = 0`, `p[1] = 6`, and `np = 2`.

Quick check: for `ESC[12;3;45m`, `feed()` passes `p[0] = 12`, `p[1] = 3`, `p[2] = 45`, and `np = 3` into `csi()`. For `"305"`, the digit loop builds `3`, then `30`, then `305`.

### Default parameters in `csi()`

At the top of `csi()`, two lines normalize the first two parameters before switching on the final byte:

```c
int a = np > 0 && p[0] > 0 ? p[0] : 1; /* missing or 0 means 1 */
int b = np > 1 && p[1] > 0 ? p[1] : 1;
```

Because `&&` binds tighter than `? :`, the first line reads `(np > 0 && p[0] > 0) ? p[0] : 1`: if a first parameter was supplied and is not `0`, use `p[0]`, otherwise fall back to `1`. The second line applies the same rule to `p[1]` when `np > 1`.

That single convention handles every movement default at once:

| Sequence | `np` | `p[0]` | `p[1]` | `a` | `b` | Result |
|---|---:|---:|---:|---:|---:|---|
| `ESC[H` | 0 | 0 | 0 | 1 | 1 | `CUP` to `(0, 0)` |
| `ESC[10H` | 1 | 10 | 0 | 10 | 1 | `CUP` to `y = 9`, `x = 0` |
| `ESC[;6H` | 2 | 0 | 6 | 1 | 6 | `CUP` to `y = 0`, `x = 5` (empty first slot becomes `1`) |
| `ESC[3;7H` | 2 | 3 | 7 | 3 | 7 | `CUP` to `y = 2`, `x = 6` |
| `ESC[C` | 0 | 0 | 0 | 1 | 1 | `CUF` by 1 |
| `ESC[0C` | 1 | 0 | 0 | 1 | 1 | `CUF` by 1 (`0` counts as `1`) |

Each `switch (final)` branch then turns those normalized numbers into zero-based state:

| Case | Meaning | Update |
|---|---|---|
| `'H'` | `a` is 1-based row, `b` is 1-based column | `y = a - 1`, `x = b - 1` |
| `'G'` | `a` is 1-based column | `x = a - 1` |
| `'C'` | `a` is a cell count to move right | `x = x + a` (a relative count, not a position, so no `- 1`) |
| `'m'` | SGR color codes | calls `sgr(t, p, np)` with the raw array |

Wrapping each cursor update in `clamp()` keeps the cursor inside the screen, matching a real terminal where `ESC[99C` stops at the last column instead of walking off the edge. Notice why `'m'` ignores `a` and `b`: for SGR, an omitted parameter means `0` (reset), not `1`, so `ESC[m` means `ESC[0m`. Passing raw `p` and `np` lets `sgr()` handle `np == 0` on its own and decode the two-digit `30` to `37`, `39`, `40` to `47`, and `49` color codes covered in [Escape Sequence [Part 4]](/blog/terminal/05-escape-sequence-part-4/#reading-sgr-color-codes-as-two-digits).

Quick check: for `ESC[5;0H`, `a` is `5` and `b` is `1` (because `p[1]` is `0`), so the cursor lands at zero-based `(0, 4)`.

### How `show()` prints the screen and color map

`show()` takes `const struct term *t` because it only inspects the emulator without changing any state. Its outer loop walks rows (`y`) and two inner loops walk columns (`x`), matching the `t->ch[y][x]` array layout and printing each row twice side by side (spaces shown as `·` below so the 20-column width is visible):

| Code piece | Output for row 0 |
|---|---|
| `printf("\|")` | `\|` |
| First `x` loop (`ch`) | `OK···X··············` |
| `printf("\|   ")` | `\|···` |
| Second `x` loop (`cfg`) | `22..................` |
| `printf("\n")` | newline |

The `|` borders make trailing spaces inside the 20-column screen visible. In the second loop, `t->cfg[y][x] < 0 ? '.' : '0' + t->cfg[y][x]` prints `.` for default foreground (`-1`) and converts color indices `0` through `7` into `'0'` through `'7'` with the same `'0' + digit` trick from `write_uint`. Finally, `cursor (6, 0)  fg -1  bg -1` prints the terminal's remembered state underneath the grid, separating the two things a renderer tracks: what is drawn on screen (the screen buffer) and what the terminal remembers between bytes (the cursor and color caches).

## Exercise 2: Checking the emulator with a state test table

Checking one stream by eye catches only the bugs that stream happens to trigger. If you write this emulator from scratch, four bugs show up repeatedly, and three of them stay completely silent on the `OK   X` stream:

1. Writing `t->x = clamp(a - 1, 0, W - 1);` inside `case 'C':` copies `CHA`'s absolute formula into `CUF`. On `ESC[3C` with the cursor at `x = 2`, `3 - 1` leaves `x = 2` instead of `2 + 3 = 5`, printing `OKX` instead of `OK   X`.
2. Writing `else if (v >= 39)` instead of `else if (v == 39)` in `sgr()` swallows every background code from `40` to `47` and `49`. Any background code matches that branch first and resets `fg = -1`, so the background branches below it never run.
3. Writing `int b = np > 1 && p[0] > 0 ? p[1] : 1;` checks `p[0]` instead of `p[1]`. On `ESC[;6H`, `p[0]` is `0`, so `b` falls back to `1` and the cursor lands on column `1` instead of column `6`.
4. Dropping the inner parentheses in `while (i < n && s[i] < 0x40 || s[i] > 0x7e)` lets `&&` bind tighter than `||`. When `i == n`, the loop still reads `s[i]` one byte past the end. That only avoids crashing on C string literals because of their trailing `\0`, and reads out-of-bounds memory on raw output buffers. Compiling with `-Wall` flags this line with a warning about `'&&' within '||'`.

Instead of relying on one visual check, we can test the emulator automatically against a table of streams and expected final states `(x, y, fg, bg)`. That is the same pattern byte-exact terminal renderer test suites use.

Create `c2_s1_ex2.c` by copying everything from `c2_s1_ex1.c` except `show()` and `main()`, and adding a table-driven test runner at the bottom:

```c
#include <stdio.h>
#include <string.h>

#define W 20
#define H 4

/* The terminal state a renderer caches, plus a screen buffer. */
struct term {
  int x, y;       /* cursor, 0-based */
  int fg, bg;     /* -1 = default, 0..7 = color */
  char ch[H][W];  /* what is drawn in each cell */
  int cfg[H][W];  /* the fg each cell was drawn with */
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

struct tcase {
  const char *name;
  const char *stream;
  int x, y, fg, bg; /* expected state after the stream */
};

int main(void) {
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
  int n = (int)(sizeof cases / sizeof cases[0]);
  int failed = 0;

  for (int i = 0; i < n; i++) {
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
  printf("%d of %d passed\n", n - failed, n);
  return failed != 0;
}
```

Compile with `-Wall -Wextra` and run:

```bash
cc -std=c11 -Wall -Wextra -o c2_s1_ex2 c2_s1_ex2.c
./c2_s1_ex2
```

With the clean listing above, every case passes and the program exits with status `0`:

```text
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
```

Notice what happens if you introduce Bug 2 (`v >= 39`) on purpose and run the suite: `fg and bg` fails with `got (0,0) fg -1 bg -1   want (0,0) fg 7 bg 1`. Even though `37` ran first and set `fg = 7`, the very next parameter `41` matched `v >= 39` and reset `fg` back to `-1` while leaving `bg` untouched. Returning `failed != 0` from `main()` ensures any test runner sees a non-zero exit code the moment one case disagrees with the expected state.

## Exercise 3: Checking the dual-cache renderer with the emulator

Now we connect the two halves of the series. In [Escape Sequence [Part 4]](/blog/terminal/05-escape-sequence-part-4/), we built `s4_ex3.c` to cut output bytes using a paint cache and an SGR cache. With a working emulator, we can verify automatically whether that shorter output is still right. Any optimization that saves bytes while drawing the wrong cell or leaving a cache out of sync with the terminal is a bug.

The check feeds the renderer's byte buffer straight into `feed()` without writing anything to a real terminal, then asks three questions comparing the renderer's own state against the emulator's state:

| Question | Renderer says | Emulator says |
|---|---|---|
| 1. Is every run drawn right? | `runs[]` (`text`, `fg`) | `t.ch` and `t.cfg` at each cell |
| 2. Is the paint cache right? | `o->cx`, `o->cy` | `t.x`, `t.y` |
| 3. Is the SGR cache right? | `o->cur_fg`, `o->cur_bg` | `t.fg`, `t.bg` |

Create `c2_s1_ex3.c` from three pieces:

1. From `c2_s1_ex2.c`, copy everything above `struct tcase`: the `#include` lines, `W`, `H`, `struct term`, `term_init`, `clamp`, `draw`, `sgr`, `csi`, and `feed`.
2. From `s4_ex3.c` in [Escape Sequence [Part 4]](/blog/terminal/05-escape-sequence-part-4/), copy everything except `#define _POSIX_C_SOURCE 200809L`, its `#include` lines, and `main()`: `write_uint`, `cup`, `cha`, `cuf`, `best_move`, `UNKNOWN`, `struct out`, `put_sgr`, `struct run`, `put_text`, `put_move`, `put_raw`, and `render`. You do not need `#include <unistd.h>` here because this file never calls `write()`.
3. Add `check()` and `main()` at the bottom. Note that `render()` starts with `ESC[2J` (clear screen), which `csi()` does not implement. That is harmless here because `term_init()` already initializes the grid to spaces and `feed()` consumes `ESC[2J` without drawing anything:

```c
/* Feed the renderer's bytes into the emulator and compare. */
static int check(const char *label, const struct out *o, const struct run *r,
                 size_t n) {
  struct term t;
  term_init(&t);
  feed(&t, o->buf, o->len);

  int bad = 0;
  for (size_t i = 0; i < n; i++) { /* 1. is every run on screen, in its color? */
    for (int k = 0; r[i].text[k] != '\0'; k++) {
      int x = r[i].x + k, y = r[i].y;
      if (t.ch[y][x] != r[i].text[k] || t.cfg[y][x] != r[i].fg) {
        printf("  %s: cell (%d,%d) has '%c' fg %d, want '%c' fg %d\n", label, x,
               y, t.ch[y][x], t.cfg[y][x], r[i].text[k], r[i].fg);
        bad++;
      }
    }
  }
  if (t.x != o->cx || t.y != o->cy) { /* 2. does the paint cache match? */
    printf("  %s: paint cache says (%d,%d), terminal is at (%d,%d)\n", label,
           o->cx, o->cy, t.x, t.y);
    bad++;
  }
  if (t.fg != o->cur_fg || t.bg != o->cur_bg) { /* 3. does the SGR cache match? */
    printf("  %s: SGR cache says fg %d bg %d, terminal has fg %d bg %d\n", label,
           o->cur_fg, o->cur_bg, t.fg, t.bg);
    bad++;
  }
  printf("%s: %zu bytes, %s\n", label, o->len, bad ? "WRONG" : "ok");
  return bad;
}

int main(void) {
  static const struct run runs[] = {
      {0, 0, "CPU", 6, -1},
      {4, 0, "42%", -1, -1},
      {10, 0, "MEM", 6, -1},
      {14, 0, "61%", -1, -1},
      {0, 1, "OK", 2, -1},
  };
  size_t n = sizeof runs / sizeof runs[0];

  struct out naive, smart;
  render(&naive, 0, runs, n);
  render(&smart, 1, runs, n);

  int bad = check("naive", &naive, runs, n) + check("smart", &smart, runs, n);
  return bad != 0;
}
```

Compile and run:

```bash
cc -std=c11 -Wall -Wextra -o c2_s1_ex3 c2_s1_ex3.c
./c2_s1_ex3
```

Both renders draw every cell in the right place and color, and both paint caches agree with the cursor, yet both fail question 3:

```text
  naive: SGR cache says fg 2 bg -1, terminal has fg -1 bg -1
naive: 100 bytes, WRONG
  smart: SGR cache says fg 2 bg -1, terminal has fg -1 bg -1
smart: 80 bytes, WRONG
```

(If your `s4_ex3.c` uses `cup_short` from Part 2 instead of full `cup`, the byte totals read `90` and `73`, with the exact same SGR cache mismatch.)

That failure is a real bug sitting inside `s4_ex3.c`, and your eyes could never have spotted it when running `s4_ex3` against a real terminal because every visible cell looked right. Before reading below the line, check `render()` in `s4_ex3.c` and find which line reset the terminal without updating the SGR cache.

---

### Where the cache and the terminal split

The rule behind this bug is short: whenever you send bytes that change the terminal's state, update the cache in the same place.

Walk through the last few steps of `render()` and compare the terminal's real foreground with the cached one. The two columns should always match:

| Step | Terminal `fg` | `o->cur_fg` | Status |
|---|---|---|---|
| `put_sgr` for `"OK"` | `2` (green) | `2` | match |
| `put_text` `"OK"` | `2` | `2` | match |
| `put_raw` `ESC[0m` | `-1` (default) | `2` | split here |
| `put_move` to `(0, 3)` | `-1` | `2` | still split |

`put_sgr` sends colors and updates the cache. `put_raw` only copies bytes. It has no idea that `ESC[0m` is a color command, so nothing tells the cache about the reset.

### The fix

Add one line right after the reset in `render()`:

```c
  put_raw(o, "\x1b[0m");
  o->cur_fg = o->cur_bg = -1; /* ESC[0m set both to default */
  put_move(o, smart, 0, 3);
```

The value is `-1` because we know exactly what the terminal holds now: default colors. Setting `UNKNOWN` would also be safe, but then the next `put_sgr` would resend colors the terminal already has, and `check()` would still print `WRONG` because it compares exact values. With the fix in place, `c2_s1_ex3` prints `ok` for both renders and exits with status `0`:

```text
naive: 100 bytes, ok
smart: 80 bytes, ok
```

### Why it matters when the screen looked right

Nothing was drawn after the reset, so the stale cache did no visible damage yet. Now suppose another green run came next:

| What happens | Result |
|---|---|
| `put_sgr` wants `fg = 2`, and the cache says `fg = 2` | sends nothing |
| The terminal really has `fg = -1` | the text appears in the default color, not green |

A stale cache makes the renderer skip bytes it actually needed to send. Every optimization that trusts a cache carries this risk, which is why feeding a renderer's output back through the emulator is worth repeating whenever the renderer changes.

## Putting it all together

Every byte sent to a terminal is an instruction to a small state machine. Cursor moves touch only `(x, y)`, SGR codes touch only `(fg, bg)`, and printable characters draw using the active colors before stepping `x` forward. Tracing that machine on paper, implementing it in 60 lines of C, verifying it against a table of expected states, and feeding a renderer's output back through it catches cache desynchronization bugs that visual inspection misses completely.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): CSI cursor movement (`CUP`, `CHA`, `CUF`) and `CSI Pm m` (SGR)
- [VT100.net DEC ANSI Parser](https://vt100.net/emu/dec_ansi_parser): Paul Williams's classic state diagram for terminal escape sequence parsing
