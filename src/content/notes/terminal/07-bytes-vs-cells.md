---
title: "Bytes vs cells: UTF-8 and wide characters in a terminal"
date: 2026-12-20T15:30:00Z
tag: ["terminal", "libterm", "c"]
summary: "Learn why UTF-8 byte length and screen column width diverge, decode UTF-8 lead-byte bitmasks in C, handle wide-character wrapping and pending wrap, and prove why a cursor cache must count columns instead of bytes or cells."
part: 7
draft: false
---

In the [previous part](/blog/terminal/06-terminal-as-state-machine/), we modeled the terminal as a small state machine, wrote a 60-line C emulator, and used it to catch a hidden SGR cache bug. Every character in those streams was plain ASCII, where one byte always equals one cell and one screen column. Real terminal screens display accented letters like `é`, Chinese, Japanese, and Korean characters like `好`, and emoji like `😀`, where byte length and column width split apart. In this part, we trace how UTF-8 bytes map to code points and screen columns, decode UTF-8 lead-byte bitmasks in C, add character widths and wide-character wrapping to our emulator, and prove why a renderer's cursor cache breaks relative moves if it counts bytes or single cells instead of columns.

<img width="1774" height="887" alt="Cozy Terminal Bytes vs Cells Night Study" src="/images/notes/terminal/cozy-terminal-night-study-06.png" />

## Two rules behind bytes and columns

Keep two rules in mind for every character you send to a terminal:

1. Bytes decide how long the output buffer is. Columns decide where the cursor ends up. For ASCII those two numbers match, and for almost everything else they do not.
2. A wide character, such as most Chinese, Japanese, and Korean characters and most emoji, occupies 2 columns. After drawing one, the terminal moves the cursor forward by 2 columns.

Three terms show up everywhere in terminal code. UTF-8 is the byte encoding terminals read, using 1 to 4 bytes per character. A code point is the number Unicode assigns to a character, such as `U+597D` for `好`. A column is one horizontal cell slot on the terminal grid.

| Character | Code point | UTF-8 bytes | Bytes | Columns |
|---|---|---|---:|---:|
| `A` | `U+0041` | `41` | 1 | 1 |
| `é` | `U+00E9` | `C3 A9` | 2 | 1 |
| `好` | `U+597D` | `E5 A5 BD` | 3 | 2 |
| `😀` | `U+1F600` | `F0 9F 98 80` | 4 | 2 |

Notice that there is no formula connecting the last two columns. The letter `é` takes 2 bytes in UTF-8 yet occupies only 1 column, while `好` takes 3 bytes and occupies 2 columns. Byte length tells you nothing about display width, so terminals and renderers look up the width of each code point in a `wcwidth` table.

<img width="960" height="450" alt="Comparison of UTF-8 byte length versus terminal screen columns for A, e-acute, CJK character, and emoji, plus UTF-8 lead byte bitmask decoding." src="/images/notes/terminal/bytes-vs-columns-utf8.svg" loading="lazy" decoding="async" />

### Quick check on paper

Before writing any code, count the bytes and columns for the string `"é好A"`.

---

`"é好A"` is 6 bytes (`2 + 3 + 1`) and 4 columns (`1 + 2 + 1`). On screen it takes the same width as four ASCII letters, while in the output buffer it takes as much space as six.

## Why a wrong cache breaks relative moves

Suppose a renderer places `好` in cell `0` and updates its cursor cache by counting cells (`cur_x = x + 1`) instead of columns (`cur_x = x + 2`). When it prints `好AB` starting at `(0, 0)`, its cache falls one column behind the real terminal:

| Step | Cached `cur_x` | Real `x` | What happens |
|---|---:|---:|---|
| Draw `好` at `(0, 0)` | `0 + 1 = 1` | `2` | Cache is one column short |
| Skip cell `1` | `1` | `2` | Cell `1` was not updated |
| Draw `AB` at `(2, 0)` | `1 != 2`, emit `CUP` | `2` | `ESC[1;3H` lands at the right spot |

If the renderer always emits a full `CUP` (`ESC[r;cH`), the bug stays invisible because `CUP` is absolute and ignores where the cursor came from. The moment you optimize cursor movement with relative `CUF` (`ESC[nC`), the stale cache breaks the screen.

Take a wide character at `x = 10` followed by a run at `x = 12`:

1. The cache thinks the cursor is at `11`, while the real terminal is at `12`.
2. To reach column `12`, absolute `CHA` (`ESC[13G`) costs 5 bytes, while relative `CUF` (`ESC[1C`) costs 4 bytes, so the optimizer picks `CUF`.
3. The terminal moves 1 column right from its real position `12` to `13`, drawing the run one column too far right.

A renderer avoids this bug in one of two ways: store a wide-tail marker in the second cell so counting cells automatically counts columns, or mark the cursor cache unknown after emitting a wide character so the next move falls back to an absolute command.

## Before we code: autowrap and pending wrap

In Part 6, our emulator clamped `x` at the right edge without wrapping to the next row. Before adding UTF-8 and wide characters, we need one extra bit of terminal state: `pending`.

On a 5-column screen (`W = 5`), drawing `ABCDE` fills columns `0` through `4`. A real terminal does not immediately jump the cursor to row `1`. Instead, it leaves the cursor at `(4, 0)` and sets a pending wrap flag (`pending = 1`). The wrap only happens if another printable character arrives:

| Input after `ABCDE` | What happens | Resulting cursor | `pending` |
|---|---|---|---|
| `X` | Wraps to `(0, 1)`, draws `X`, moves right | `(1, 1)` | `0` |
| `\r` | Cancels pending wrap, jumps to column `0` | `(0, 0)` | `0` |
| `ESC[3G` (`CHA`) | Cancels pending wrap, moves to column `2` on row `0` | `(2, 0)` | `0` |
| `ESC[31m` (`SGR`) | Changes color only, keeps pending wrap active | `(4, 0)` | `1` |

Because `CHA` cancels a pending wrap without moving to row `1`, sending `ABCDE` followed by `ESC[3G` and `XY` overwrites `C` and `D` on row `0` instead of drawing on row `1`. Every cursor move clears `pending`, while SGR leaves it alone.

## Step 1: Decode UTF-8 bytes into code points

Right now, `feed()` treats every byte that is not `\r` or `ESC` as a single character. If you feed it `é` (`0xC3 0xA9`), it calls `draw()` twice and moves the cursor 2 columns instead of 1. Before the emulator can look up a character's width, it has to group UTF-8 bytes into whole characters.

UTF-8 encodes each character's byte length in the top bits of its first byte (the lead byte). Every remaining byte in that character is a continuation byte starting with the two bits `10`. In the table below, `x` marks payload bits that build the Unicode code point:

| Lead byte pattern | Byte length | Payload bits carried |
|---|---:|---|
| `0xxxxxxx` | 1 | `7` (plain ASCII) |
| `110xxxxx` | 2 | `5 + 6` from the next byte |
| `1110xxxx` | 3 | `4 + 6 + 6` |
| `11110xxx` | 4 | `3 + 6 + 6 + 6` |
| `10xxxxxx` | invalid lead | continuation byte, never starts a character |

### Reading the bitmasks

UTF-8 decoders in C check those top bit patterns with hexadecimal masks and the bitwise AND operator (`&`). Each hexadecimal digit stands for exactly 4 bits:

```text
0 = 0000    7 = 0111    C = 1100    F = 1111
1 = 0001    8 = 1000    E = 1110
```

Translating one digit at a time gives `0xE0 = 1110 0000` and `0xC0 = 1100 0000`. The `&` operator compares two bytes bit by bit and outputs `1` only where both inputs have `1`. Everywhere the mask has `1`, your bit is kept. Everywhere the mask has `0`, your bit is cleared to `0`.

Trace `é`, whose first byte is `0xC3` (`1100 0011`). First, check the label with `(c & 0xE0) == 0xC0`:

```text
c      0xC3   1100 0011
mask   0xE0   1110 0000
result 0xC0   1100 0000   equals 0xC0 -> starts with 110, so len = 2
```

Next, strip the `110` label and keep the bottom 5 payload bits with `c & 0x1F`:

```text
c      0xC3   1100 0011
mask   0x1F   0001 1111
result 0x03   0000 0011   first 5 bits of the code point
```

Every branch in the decoder follows the same two-mask pattern: one mask checks the top label bits, and a second mask extracts the bottom payload bits.

| First byte | Check with | Must equal | Data mask | Length |
|---|---|---|---|---:|
| `0xxxxxxx` | `c < 0x80` | `true` | all of `c` | 1 |
| `110xxxxx` | `c & 0xE0` | `0xC0` | `c & 0x1F` | 2 |
| `1110xxxx` | `c & 0xF0` | `0xE0` | `c & 0x0F` | 3 |
| `11110xxx` | `c & 0xF8` | `0xF0` | `c & 0x07` | 4 |

Since `0x80` is `1000 0000`, any unsigned byte smaller than `0x80` has a top bit of `0` and is plain ASCII. If a byte matches none of the four labels, it cannot start a character, so the decoder emits `0xFFFD` (the Unicode replacement character) and skips 1 byte.

Try one by hand: the first byte of `😀` is `0xF0`. What are its 8 bits, and which branch does it take?

---

`0xF0` is `1111 0000`. Its top five bits are `11110`, so `(c & 0xF8) == 0xF0` matches and sets `len = 4`.

### Writing `utf8_decode()` in C

```c
/* Read one UTF-8 character at s. Stores its code point in *cp and
 * returns how many bytes it used so the caller can skip past them. */
static int utf8_decode(const unsigned char *s, size_t n, unsigned *cp) {
  unsigned c = s[0];
  int len;

  /* The top bits of the first byte say how long the character is. */
  if (c < 0x80) { /* 0xxxxxxx: ASCII, one byte */
    *cp = c;
    return 1;
  } else if ((c & 0xE0) == 0xC0) { /* 110xxxxx: 2 bytes */
    len = 2;
    *cp = c & 0x1F; /* drop the label, keep the 5 data bits */
  } else if ((c & 0xF0) == 0xE0) { /* 1110xxxx: 3 bytes */
    len = 3;
    *cp = c & 0x0F;
  } else if ((c & 0xF8) == 0xF0) { /* 11110xxx: 4 bytes */
    len = 4;
    *cp = c & 0x07;
  } else { /* not a lead byte, skip it */
    *cp = 0xFFFD;
    return 1;
  }

  if ((size_t)len > n) { /* the stream ends mid-character */
    *cp = 0xFFFD;
    return (int)n;
  }

  /* Each continuation byte 10xxxxxx adds 6 more data bits on the right. */
  for (int i = 1; i < len; i++)
    *cp = (*cp << 6) | (s[i] & 0x3F);
  return len;
}
```

Using `const unsigned char *` is essential. On most C compilers, plain `char` is signed, so `0xE5` would be `-27`, making `c < 0x80` evaluate to true and breaking every multi-byte character.

Trace `好` (`E5 A5 BD`) through the loop to see how `*cp = (*cp << 6) | (s[i] & 0x3F)` assembles the code point:

| Byte | Bits | Pattern | Payload | `*cp` after |
|---|---|---|---|---|
| `E5` | `1110 0101` | `1110xxxx` | `0101` | `0x5` (`len = 3`) |
| `A5` | `1010 0101` | `10xxxxxx` | `100101` | `(0x5 << 6) \| 0x25 = 0x165` |
| `BD` | `1011 1101` | `10xxxxxx` | `111101` | `(0x165 << 6) \| 0x3D = 0x597D` |

Shifting left by 6 bits (`<< 6`) frees up space for 6 new bits on the right, and `|` fills them in. It is the exact same idea as `p = p * 10 + digit` from the CSI parser in Part 6, just in base 64 instead of base 10.

To verify `utf8_decode()` on its own before wiring it into `feed()`, you can loop over `"é好A😀"` in `main()`:

```c
  const char *text = "é好A😀";
  const unsigned char *s = (const unsigned char *)text;
  size_t text_len = strlen(text), i = 0;
  while (i < text_len) {
    unsigned cp;
    int len = utf8_decode(s + i, text_len - i, &cp);
    /* %.*s prints exactly len bytes: one whole character */
    printf("%.*s  %d bytes  U+%04X\n", len, text + i, len, cp);
    i += (size_t)len;
  }
```

That loop prints one line per decoded character, with byte lengths adding up to `10`:

```text
é  2 bytes  U+00E9
好  3 bytes  U+597D
A  1 bytes  U+0041
😀  4 bytes  U+1F600
```

One easy C pitfall when adding a temporary test block above an existing test loop: do not name both counts `n`. If the decode block defines `size_t n = strlen(text)` (`10`) and you rename the test array count to `tn` (`9`) while leaving `for (int i = 0; i < n; i++)` in the test loop, the compiler will not complain because `n` is still in scope. The loop will read slot `9` past the end of the 9-element array and crash with `SIGSEGV`. Giving counters clear names like `text_len` and `ncases` prevents the bug altogether.

## Step 2: Teach `feed()` to read whole characters

Next, connect `utf8_decode()` to `feed()`. Instead of pulling one byte with `char c = s[i++]` at the top of the loop, leave `i` pointing at the first byte of the current token so the `else` branch can hand `s + i` straight to `utf8_decode()`:

```c
    } else {
      unsigned cp;
      i += (size_t)utf8_decode((const unsigned char *)s + i, n - i, &cp);
      /* A cell holds one char, so non-ASCII shows as '#' for now. */
      draw(t, cp < 0x80 ? (char)cp : '#', 1);
    }
```

Since our toy screen buffer stores `char ch[H][W]`, each cell can only hold a single ASCII byte, so we draw any non-ASCII code point as `#`. That is plenty for verifying cursor movement.

When writing UTF-8 test cases with hex escapes in C, split the string literal right after the hex bytes:

```c
{"2-byte char", "\xc3\xa9" "AB", "#AB  ", "     ", 3, 0, 0},
```

A C `\x` escape keeps consuming hexadecimal digits for as long as it sees them. Writing `"\xc3\xa9AB"` would read `\xa9A` as a single escape because `A` is a valid hex digit. Placing two string literals side by side tells the compiler to concatenate them after parsing each escape separately.

Trace `"\xc3\xa9" "AB"` through `feed()`:

| `i` before | `s[i]` | `utf8_decode` reads | `len` | `i` after | Draws | Cursor `x` after |
|---:|---|---|---:|---:|---|---:|
| `0` | `C3` | `C3 A9` | `2` | `2` | `'#'` | `1` |
| `2` | `41` | `41` | `1` | `3` | `'A'` | `2` |
| `3` | `42` | `42` | `1` | `4` | `'B'` | `3` |

`é` consumes 2 bytes from the stream and moves the cursor 1 column, so `"éAB"` leaves the cursor at column `3` instead of `4`.

## Step 3: Add character width and wide-character wrapping

Now `feed()` knows where every character starts and ends, so it can ask how many screen columns that code point takes. Add a compact `width()` function covering the most common 2-column ranges:

```c
/* How many columns a character takes: a compact subset of wcwidth. */
static int width(unsigned cp) {
  if ((cp >= 0x1100 && cp <= 0x115F) || /* Korean letters */
      (cp >= 0x2E80 && cp <= 0xA4CF) || /* Chinese and Japanese */
      (cp >= 0xAC00 && cp <= 0xD7A3) || /* Korean syllables */
      (cp >= 0x1F300 && cp <= 0x1F64F)) /* common emoji */
    return 2;
  return 1;
}
```

Now update `draw()` to accept the width `w`. A wide character has two special rules:

1. If only 1 column is left on the current row (`t->x + w > W`), a 2-column character cannot split across two lines. The terminal leaves the last column blank and wraps the whole character to column `0` of the next row.
2. When `w == 2`, the character owns two cells. We put `#` in `t->ch[t->y][t->x]` and a tail marker `>` in `t->ch[t->y][t->x + 1]`, then advance `t->x += w`.

```c
/* Draw one character that is w columns wide. */
static void draw(term *t, char c, int w) {
  /* Wrap if one is pending, or if the character does not fit in this row. */
  if (t->pending || t->x + w > W) {
    t->x = 0;
    if (t->y < H - 1)
      t->y++; /* a real terminal scrolls on the last row, we just stay */
    t->pending = 0;
  }

  t->ch[t->y][t->x] = c;
  if (w == 2) /* a wide character also owns the next cell */
    t->ch[t->y][t->x + 1] = '>';

  t->x += w;       /* move by columns, not by bytes */
  if (t->x >= W) { /* past the edge: stay in the last column, wrap later */
    t->x = W - 1;
    t->pending = 1;
  }
}
```

In `feed()`, pass `width(cp)` as the third argument to `draw()`. Trace the two row-edge cases on a 5-column row (`W = 5`) when `好` (`w = 2`) arrives:

| Stream | `x` before `好` | `x + w > 5`? | Drawn at | `x` after | `pending` |
|---|---:|---|---|---:|---:|
| `ABC好` | `3` | `5 > 5` (no) | row `0`, cols `3` and `4` (`ABC#>`) | `5`, clamped to `4` | `1` |
| `ABCD好` | `4` | `6 > 5` (yes) | row `1`, cols `0` and `1` (`#>`) | `2` | `0` |

<img width="960" height="460" alt="Wide character wrapping at the 5-column row edge and how counting cells instead of columns causes relative CUF moves to drift one column too far right." src="/images/notes/terminal/wide-char-wrap-and-cache-drift.svg" loading="lazy" decoding="async" />

## Step 4: Catch a cursor cache bug with `try_cache()`

With UTF-8 decoding and column widths working, our emulator can reproduce the exact cache drift bug from earlier. Suppose a renderer draws `好` at column `0`, then wants to draw `X` at column `3`.

We test three strategies for what the renderer believes its cursor cache holds after drawing `好`:

```c
/* Draw a wide character, then move to column 3 and draw X.
 * cache_x is where the renderer believes the cursor is after it.
 * -1 means it does not know. */
static void try_cache(const char *name, int cache_x) {
  const int target = 3;
  char s[32];
  int n;

  if (cache_x < 0) /* unknown: CHA names the column, so no cache is needed */
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dGX", target + 1);
  else /* CUF moves by a distance, so it is only as right as the cache */
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dCX", target - cache_x);

  term t;
  term_init(&t);
  feed(&t, s, (size_t)n);
  printf("%-14s |%.5s|  %s\n", name, t.ch[0],
         t.ch[0][target] == 'X' ? "ok" : "WRONG");
}
```

In every row below, the real terminal cursor is at column `2` after drawing `好`:

| Strategy | Cached `cache_x` | Move emitted | Real cursor after move | Where `X` lands |
|---|---:|---|---:|---|
| `count cells` | `1` | `ESC[2C` | `2 + 2 = 4` | column `4` (`WRONG`) |
| `count columns` | `2` | `ESC[1C` | `2 + 1 = 3` | column `3` (`ok`) |
| `forget` | `-1` (unknown) | `ESC[4G` | `3` | column `3` (`ok`) |

Why does `forget` still land in the right column even though it has no idea where the cursor is? Because `ESC[4G` (`CHA`) is an absolute column address (1-based column 4, which is 0-based column 3), so it works from anywhere on the row. Relative `ESC[2C` (`CUF`) means "move 2 columns right from wherever you are", which only works when your cache matches the terminal.

## The complete program: `c2_s3.c`

Here is the full, self-contained emulator combining pending wrap, UTF-8 decoding, display widths, ten table-driven test cases, and the three `try_cache()` checks. Colors are left out of this file because SGR sequences never move the cursor (`csi()` ignores `'m'` without clearing `pending`).

Follow one byte stream from top to bottom inside `feed()`:

```text
feed          inspects the next bytes in the stream
  \r          sets x = 0 and clears pending wrap
  ESC[ ...    csi() moves the cursor (and ignores SGR 'm')
  other       utf8_decode() -> how many bytes?
              width()       -> how many columns?
              draw()        -> fill cells, advance x by width, maybe wrap
```

Create `c2_s3.c`:

```c
#include <stdio.h>
#include <string.h>

#define W 5
#define H 3

/* The terminal's state: where the cursor is and what each cell shows. */
typedef struct {
  int x, y;
  int pending; /* 1 = last column was drawn, the next character wraps */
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

/* Read one UTF-8 character at s. Stores its code point in *cp and
 * returns how many bytes it used. */
static int utf8_decode(const unsigned char *s, size_t n, unsigned *cp) {
  unsigned c = s[0];
  int len;

  /* The top bits of the first byte say how long the character is. */
  if (c < 0x80) { /* 0xxxxxxx: ASCII, one byte */
    *cp = c;
    return 1;
  } else if ((c & 0xE0) == 0xC0) { /* 110xxxxx: 2 bytes */
    len = 2;
    *cp = c & 0x1F; /* drop the label, keep the data bits */
  } else if ((c & 0xF0) == 0xE0) { /* 1110xxxx: 3 bytes */
    len = 3;
    *cp = c & 0x0F;
  } else if ((c & 0xF8) == 0xF0) { /* 11110xxx: 4 bytes */
    len = 4;
    *cp = c & 0x07;
  } else { /* not a lead byte, skip it */
    *cp = 0xFFFD;
    return 1;
  }

  if ((size_t)len > n) { /* the stream ends mid-character */
    *cp = 0xFFFD;
    return (int)n;
  }

  /* Each following byte adds 6 more data bits on the right. */
  for (int i = 1; i < len; i++)
    *cp = (*cp << 6) | (s[i] & 0x3F);
  return len;
}

/* How many columns a character takes: a compact subset of wcwidth. */
static int width(unsigned cp) {
  if ((cp >= 0x1100 && cp <= 0x115F) || /* Korean letters */
      (cp >= 0x2E80 && cp <= 0xA4CF) || /* Chinese and Japanese */
      (cp >= 0xAC00 && cp <= 0xD7A3) || /* Korean syllables */
      (cp >= 0x1F300 && cp <= 0x1F64F)) /* common emoji */
    return 2;
  return 1;
}

/* Draw one character that is w columns wide. */
static void draw(term *t, char c, int w) {
  /* Wrap if one is pending, or if the character does not fit in this row. */
  if (t->pending || t->x + w > W) {
    t->x = 0;
    if (t->y < H - 1)
      t->y++; /* a real terminal scrolls on the last row, we just stay */
    t->pending = 0;
  }

  t->ch[t->y][t->x] = c;
  if (w == 2) /* a wide character also owns the next cell */
    t->ch[t->y][t->x + 1] = '>';

  t->x += w;       /* move by columns, not by bytes */
  if (t->x >= W) { /* past the edge: stay in the last column, wrap later */
    t->x = W - 1;
    t->pending = 1;
  }
}

/* Run one finished escape sequence: p holds its np numbers. */
static void csi(term *t, char final, const int *p, int np) {
  int a = np > 0 && p[0] > 0 ? p[0] : 1; /* missing or 0 means 1 */
  int b = np > 1 && p[1] > 0 ? p[1] : 1;

  if (final == 'm') /* colors: they never move the cursor, so skip them */
    return;

  t->pending = 0; /* every move cancels the pending wrap */
  switch (final) {
  case 'H': /* CUP: row first, then column, both counted from 1 */
    t->y = clamp(a - 1, 0, H - 1);
    t->x = clamp(b - 1, 0, W - 1);
    break;
  case 'G': /* CHA: go to a column */
    t->x = clamp(a - 1, 0, W - 1);
    break;
  case 'C': /* CUF: go right by a distance */
    t->x = clamp(t->x + a, 0, W - 1);
    break;
  }
}

/* Read a stream of bytes the way a terminal does. */
static void feed(term *t, const char *s, size_t n) {
  size_t i = 0;
  while (i < n) {
    if (s[i] == '\r') {
      t->x = 0;
      t->pending = 0;
      i++;
    } else if (s[i] == '\x1b' && i + 1 < n && s[i + 1] == '[') {
      int p[8] = {0}, np = 0, have = 0;
      i += 2; /* skip ESC and [ */
      while (i < n && (s[i] < 0x40 || s[i] > 0x7e)) { /* until final byte */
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
        np++; /* the last number has no ; after it */
      if (np > 8)
        np = 8;
      if (i < n)
        csi(t, s[i++], p, np);
    } else {
      unsigned cp;
      i += (size_t)utf8_decode((const unsigned char *)s + i, n - i, &cp);
      /* A cell holds one char, so non-ASCII shows as '#'. */
      draw(t, cp < 0x80 ? (char)cp : '#', width(cp));
    }
  }
}

typedef struct {
  const char *name;
  const char *stream;
  const char *row0, *row1;
  int x, y, pending; /* the state we expect after the stream */
} tcase;

/* Draw a wide character, then move to column 3 and draw X.
 * cache_x is where the renderer believes the cursor is after it.
 * -1 means it does not know. */
static void try_cache(const char *name, int cache_x) {
  const int target = 3;
  char s[32];
  int n;

  if (cache_x < 0) /* unknown: CHA names the column, so no cache is needed */
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dGX", target + 1);
  else /* CUF moves by a distance, so it is only as right as the cache */
    n = snprintf(s, sizeof s, "\xe5\xa5\xbd\x1b[%dCX", target - cache_x);

  term t;
  term_init(&t);
  feed(&t, s, (size_t)n);
  printf("%-14s |%.5s|  %s\n", name, t.ch[0],
         t.ch[0][target] == 'X' ? "ok" : "WRONG");
}

int main(void) {
  static const tcase cases[] = {
      /* wrapping and moves */
      {"fill the row", "ABCDE", "ABCDE", "     ", 4, 0, 1},
      {"one more char", "ABCDEX", "ABCDE", "X    ", 1, 1, 0},
      {"CR cancels", "ABCDE\rX", "XBCDE", "     ", 1, 0, 0},
      {"CUP cancels", "ABCDE\x1b[2;1HX", "ABCDE", "X    ", 1, 1, 0},
      {"SGR keeps it", "ABCDE\x1b[31mX", "ABCDE", "X    ", 1, 1, 0},
      /* 2 bytes, 1 column. Split so \xa9A is not read as one escape */
      {"2-byte char", "\xc3\xa9" "AB", "#AB  ", "     ", 3, 0, 0},
      /* 3 and 4 bytes, 2 columns. > marks the second half */
      {"3-byte wide", "\xe5\xa5\xbd" "AB", "#>AB ", "     ", 4, 0, 0},
      {"4-byte wide", "\xf0\x9f\x98\x80" "A", "#>A  ", "     ", 3, 0, 0},
      /* two columns free: it fits exactly, so the wrap is pending */
      {"wide fills row", "ABC" "\xe5\xa5\xbd", "ABC#>", "     ", 4, 0, 1},
      /* one column free: the whole character goes to the next row */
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

  try_cache("count cells", 1);   /* the wide character counted as one cell */
  try_cache("count columns", 2); /* counted as two columns */
  try_cache("forget", -1);       /* cache thrown away after it */
  return failed != 0;
}
```

Compile and run:

```bash
cc -std=c11 -Wall -Wextra -o c2_s3 c2_s3.c && ./c2_s3
```

You should see all 10 table tests pass, followed by the three cache checks:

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

The `WRONG` line is intentional. It shows the exact failure mode: the cache says column `1`, the real terminal is at column `2`, and the relative `ESC[2C` move lands `X` at column `4` instead of `3`.

## Paper check: combine wrapping, wide characters, and SGR

Test all three ideas together on a 5-column, 3-row screen starting at `(0, 0)`. Trace this stream step by step (the spaces are only for readability and are not part of the stream):

```text
ABC   好   ESC[31m   D
```

Where does `D` appear, and what is the cursor state at the end? You can verify your answer afterwards by adding it as an 11th case in `c2_s3.c`.

---

| After | Cursor `(x, y)` | `pending` | What happened |
|---|---|---:|---|
| `ABC` | `(3, 0)` | `0` | Draws `ABC` in cols `0`, `1`, `2` |
| `好` | `(4, 0)` | `1` | Fits in cols `3` and `4`, hits the right edge |
| `ESC[31m` | `(4, 0)` | `1` | Sets foreground to red, leaves pending wrap intact |
| `D` | `(1, 1)` | `0` | Triggers pending wrap to `(0, 1)`, draws red `D`, moves right |

`D` appears at `(0, 1)` in red, and the cursor ends at `(1, 1)` with `pending = 0`.

## Putting it all together

Every character in a terminal byte stream carries two independent sizes: how many bytes it takes in UTF-8, and how many columns it occupies on screen.

| Character | Bytes | Columns |
|---|---:|---:|
| `A` | 1 | 1 |
| `é` | 2 | 1 |
| `好` | 3 | 2 |

Output buffers care about bytes. Cursor caches care about columns. Decoding UTF-8 with lead-byte bitmasks, looking up display width from the code point, handling wide characters at the row edge, and updating the cursor cache by columns rather than bytes or single cells keeps relative cursor optimizations accurate on real multilingual screens.

## Further reading

- [RFC 3629: UTF-8, a transformation format of ISO 10646](https://datatracker.ietf.org/doc/html/rfc3629): the specification for UTF-8 lead and continuation byte bit layouts
- [Unicode Standard Annex #11: East Asian Width](https://www.unicode.org/reports/tr11/): how Unicode classifies narrow and wide characters for fixed-width grids
- [POSIX `wcwidth(3)`](https://pubs.opengroup.org/onlinepubs/9699919799/functions/wcwidth.html): the standard C interface for querying a wide character's column count
