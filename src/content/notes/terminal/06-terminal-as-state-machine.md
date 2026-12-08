---
title: "Terminal as state machine"
date: 2026-12-08
tag: ["terminal", "libterm", "c"]
summary: "Model a terminal as a small state machine tracking cursor position and active colors, trace how each byte updates state, and build a 60-line C emulator to check your model against a real terminal."
part: 6
draft: true
---

In the [previous part](/blog/terminal/05-escape-sequence-part-4/), we learned how SGR color codes work, why color state carries straight through cursor moves, and how a renderer pairs a cursor cache with a color cache to cut output bytes. Now we step back and look at the terminal itself as a small state machine. Every optimization in terminal rendering depends on your program's local cache matching what the terminal actually remembers. In this part, we map out exactly which inputs change which parts of terminal state, trace a full stream step by step, predict a stream on paper, and write a 60-line C emulator so we can test our mental model directly against a real terminal.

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

Inside the `ESC [` branch, the parameter loop runs the integer-to-ASCII trick from earlier in reverse: `p[np] = p[np] * 10 + (s[i] - '0')` turns `"14"` into `14` (first `1`, then `1 * 10 + 4`). It keeps reading until it hits a final byte in the CSI final range `0x40` to `0x7E`, then hands the parsed parameter array to `csi()`.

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

## Putting it all together

Every byte sent to a terminal is an instruction to a small state machine. Cursor moves touch only `(x, y)`, SGR codes touch only `(fg, bg)`, and printable characters draw using the active colors before stepping `x` forward. Once you can trace that state machine on paper and mirror it in a 60-line emulator, you have the exact foundation needed to reason about edge cases like right-margin wrapping and cache desynchronization.

## Further reading

- [XTerm Control Sequences](https://invisible-island.net/xterm/ctlseqs/ctlseqs.html): CSI cursor movement (`CUP`, `CHA`, `CUF`) and `CSI Pm m` (SGR)
- [VT100.net DEC ANSI Parser](https://vt100.net/emu/dec_ansi_parser): Paul Williams's classic state diagram for terminal escape sequence parsing
