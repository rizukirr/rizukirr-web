---
title: "libterm: an underrated C TUI library, benchmarked against ncurses, notcurses and termbox2"
date: 2027-01-02
tag: ["libterm", "terminal", "c", "benchmark"]
summary: "I measured libterm against ncurses, notcurses and termbox2: CPU time, bytes, memory and modern keyboard input. Here are the results."
draft: false
---

If you want to write a terminal app in C, you will hear three names: ncurses, notcurses and termbox2. You will probably not hear about [libterm](https://github.com/rizukirr/libterm). It has 7 stars on GitHub as I write this.

I know that number well, because I wrote it. So you should not take my word that it is good. Instead, I ran all four libraries through the same tests, made sure they draw the same screen, and published [the benchmark](https://github.com/rizukirr/libterm-bench) so you can check me.

The short version: **libterm used the least CPU in every drawing test, and it was the only one of the four that got every key right in my input test.** It does not win everything, and I will show you where the others are better.

<img width="1774" height="887" alt="libterm, the underrated C TUI library, measured. CPU time to redraw a 200x60 screen after one keystroke: libterm 54.1 µs, termbox2 76.4 µs, ncurses 549 µs, notcurses 772 µs" src="/images/notes/libterm-underrated-c-tui-library/banner.png" />

## What libterm is

libterm is a small C11 library for drawing in a terminal and reading keys and mouse. You write characters into a grid, call `lt_present()`, and it sends only the cells that changed.

It has no dependencies, not even terminfo, and it is MIT licensed. The same code runs on Linux, macOS and Windows, where it talks to the native console API. Its API follows termbox2, so if you know that one you already know most of libterm.

## How I tested

I used the latest release of termbox2 (2.7.0), ncurses (6.6) and notcurses (3.0.18). For libterm I used the current `main` branch ([commit 9262ad4](https://github.com/rizukirr/libterm/commit/9262ad4e5bfb032dc7c36ba0d583b904b85e6a0e)), which is newer than the last release, 0.1.5. Each one ran the same five scenes on a real pseudo terminal:

- **Editor**: the app redraws everything, but only one typed character changed.
- **Pager**: every line moves up by one.
- **Dashboard**: about 10% of the cells change, in small groups.
- **Gradient**: every cell gets a new 24-bit text and background color.
- **CJK**: a full screen of two-column Chinese characters changes.

A fast library that draws the wrong thing is useless. So before timing anything, I replayed the output of each library through a terminal emulator and compared the final screens cell by cell. All four matched in every scene, at both 80x24 and 200x60.

The machine is a laptop with an Intel Core i7-13620H. I ran each test 12 times in random order and kept the fastest run, since other programs can only make a run slower. The one exception is the gradient on ncurses, which got 4 runs because each one is so slow.

## Drawing speed

This is the case you hit most often: someone presses a key, and the app redraws.

<img width="760" height="294" alt="Bar chart of CPU time per frame for one keystroke with a full redraw: libterm 54.1 µs, termbox2 76.4 µs, ncurses 549 µs, notcurses 772 µs" src="/images/notes/libterm-underrated-c-tui-library/typing-cpu.svg" loading="lazy" decoding="async" />

And here are all five scenes on a 200x60 terminal. Lower is better:

| CPU time per frame | libterm | termbox2 | ncurses | notcurses |
|---|---:|---:|---:|---:|
| Editor, one key typed | **54.1 µs** | 76.4 µs | 549 µs | 772 µs |
| Pager, one line down | **78.1 µs** | 304 µs | 608 µs | 1,330 µs |
| Dashboard, 10% changes | **74.7 µs** | 132 µs | 1,617 µs | 851 µs |
| 24-bit gradient | **1,054 µs** | 1,564 µs | 119,492 µs | 2,408 µs |
| Full screen of CJK | **225 µs** | 439 µs | 937 µs | 1,034 µs |

libterm is 1.4 to 2 times faster than termbox2, which is already a fast library, and almost 4 times faster in the pager scene. The order at the top was the same on a small 80x24 terminal.

The gradient number for ncurses is not a typo. ncurses wants a registered color pair for every mix of text and background color, and this scene needs 12,000 new ones per frame. It was not designed for that, and most apps never do it.

Does this matter to your users? For a single frame, honestly, no. At 60 frames per second you have 16,667 µs per frame, and apart from that gradient, everything here fits. It starts to matter when your app redraws all day, runs on a small board, or shares a busy server with many others.

### Where the speed does not come from

libterm compares cells with SIMD instructions, and I expected that to be the big win. So I also built it without SIMD. At its best, SIMD saved about 17% in the editor scene and 16% in the pager scene. In a typical run it saved less, and in the pager scene nothing I could measure. Even without SIMD, libterm was still faster than the other three in both scenes, so the gap comes from plain scalar code.

## Bytes sent when scrolling

CPU time is only half of the cost. Everything a library sends also has to travel to the terminal, and over a slow ssh connection you can feel that. This is how much each library sends when you scroll by one line:

<img width="760" height="294" alt="Bar chart of bytes sent per frame when scrolling one line: libterm 621, termbox2 41,334, ncurses 584, notcurses 31,449" src="/images/notes/libterm-underrated-c-tui-library/scroll-bytes.svg" loading="lazy" decoding="async" />

When you scroll, almost every cell changes, so termbox2 and notcurses send the whole screen again. ncurses and libterm notice that the lines only moved, let the terminal shift them, and draw just the new line.

ncurses sends the fewest bytes here, by a little. libterm can only do this when whole rows move. If you have two panes side by side and only one of them scrolls, libterm redraws that pane.

## Memory and size

| | libterm | termbox2 | ncurses | notcurses |
|---|---:|---:|---:|---:|
| Peak memory, editor scene | 2.4 MB | 2.5 MB | 4.0 MB | 7.0 MB |
| Allocations per frame | 0 | 0 | 0 | 12,001 |
| Small program, stripped | 47 KB | 90 KB | 15 KB | 363 KB |
| Extra shared libraries | none | none | ncurses | ncurses, libunistring, libdeflate |

The 15 KB for ncurses does not include its own 532 KB shared library. The notcurses allocations come from its call for placing one cell. I tried a call that avoids them, and it was slower.

## Modern keyboard input

This is the part I care about most. For decades, terminals have sent the same byte for `Ctrl+I` and `Tab`, and the same byte for `Enter` and `Ctrl+Enter`. Your app cannot tell them apart, no matter how good your code is.

The [kitty keyboard protocol](https://sw.kovidgoyal.net/kitty/keyboard-protocol/) fixes that, and terminals such as kitty, Ghostty, Alacritty and foot support it. But it only works if the library asks for it. So I built a fake terminal that supports the protocol, pressed the same keys in each library, and wrote down what the app received:

| Can the app tell? | libterm | termbox2 | ncurses | notcurses |
|---|---|---|---|---|
| `Ctrl+I` is not `Tab` | yes | no | no | yes |
| `Ctrl+Enter` is not `Enter` | yes | no | no | yes |
| `Ctrl+Shift+A` is not `Ctrl+A` | yes | no | no | yes |
| A key was released | yes | no | no | yes |
| `Shift` was pressed alone | yes | no | no | yes |
| Arrow key arriving in two pieces | yes | no | yes | no |
| `é` arriving in two pieces | yes | yes | yes | yes |
| Time to report `Esc` | under 1 ms | under 1 ms | 1,005 ms | under 1 ms |

The two rows about pieces are about slow connections. An arrow key is three bytes, and over ssh they can arrive in separate reads. I put 10 ms between them. termbox2 and notcurses reported `Esc`, `O`, `A`, as if you had typed it.

There is a trade-off behind that. When a terminal does not support the protocol, libterm waits 50 ms after `Esc` to see if more bytes follow. termbox2 does not wait, so its `Esc` is faster there. ncurses waits a full second by default, which you can change with `set_escdelay()`.

## The other modern features

**Frames without tearing.** libterm wraps every frame in [synchronized output](https://github.com/contour-terminal/vt-extensions/blob/master/synchronized-output.md), which tells the terminal to show the frame all at once instead of half drawn. In my capture, libterm and notcurses did this, and termbox2 and ncurses did not.

**24-bit color, and your user's theme.** You can use any RGB color. You can also ask the terminal for its real background color with `lt_is_dark_background()` and pick colors that stay readable on a light theme.

**Emoji and combined characters.** `lt_set_cell_ex()` puts a whole grapheme cluster, such as a family emoji, into one cell, and wide characters take two columns as they should.

**Real Windows support.** There is no emulation layer and no `#ifdef` in your app. Key releases and modifiers come from the console API and arrive as the same events. I only ran these benchmarks on Linux, so I make no speed claims for Windows.

Here is a complete program that uses most of this:

```c
#include "libterm/libterm.h"

int main(void) {
  if (lt_init() != LT_OK)
    return 1;
  lt_set_input_mode(LT_INPUT_ESC | LT_INPUT_RELEASE); /* opt in to key releases */
  lt_set_output_mode(LT_OUTPUT_TRUECOLOR);

  int dark = lt_is_dark_background(100) != 0; /* no answer: assume dark */
  lt_attr fg = dark ? LT_HEX(0x8BD5A8) : LT_HEX(0x1B6B3A);
  lt_print(2, 1, fg, LT_DEFAULT, "Press Ctrl+I, then Tab. Esc quits.");
  lt_present();

  struct lt_event ev;
  while (lt_poll_event(&ev) == LT_OK) {
    if (ev.type != LT_EVENT_KEY)
      continue;
    if (ev.key == LT_KEY_ESC)
      break;

    const char *what = "something else";
    if (ev.ch == 'i' && (ev.mod & LT_MOD_CTRL))
      what = "Ctrl+I";
    else if (ev.key == LT_KEY_TAB)
      what = "Tab";

    lt_clear();
    lt_printf(2, 1, fg, LT_DEFAULT, "%s %s", what,
              ev.action == LT_KEY_RELEASE ? "released" : "pressed");
    lt_present();
  }
  lt_shutdown();
  return 0;
}
```

On a terminal with the kitty protocol, it tells `Ctrl+I` from `Tab` and shows when you let go of the key. On an older terminal it still runs, and both keys show up as `Tab`.

## Coming from termbox2

libterm ships a header, `compat/termbox2.h`, that maps the `tb_` names to `lt_` ones. To test it, I built termbox2's own keyboard demo against libterm without changing its source. It builds and runs.

If your app checks for control keys like `TB_KEY_CTRL_Q`, also turn on `LT_INPUT_COMPAT`. The [porting guide](https://rizukirr.github.io/libterm-web/docs/guides/porting-from-termbox2) explains why.

## When to pick something else

libterm is young. The first release was in June 2026, it is still at 0.1, and very few people use it. Here is where I would send you elsewhere:

- You want images, video or plots in the terminal: use notcurses.
- You need unusual or very old terminals: use ncurses.
- You want a single header file that has been around longer: use termbox2.
- You want ready-made widgets and layouts: libterm has none. It gives you a grid, and the rest is yours. It also has no bracketed paste yet.

If you want something small and fast, with modern keyboard support and no dependencies, I think libterm deserves a look.

## Try it

With CMake:

```cmake
include(FetchContent)
FetchContent_Declare(libterm
    GIT_REPOSITORY https://github.com/rizukirr/libterm
    GIT_TAG        9262ad4e5bfb032dc7c36ba0d583b904b85e6a0e)
FetchContent_MakeAvailable(libterm)

target_link_libraries(myapp PRIVATE Libterm::libterm)
```

That is the exact version I measured. Once a release newer than 0.1.5 is out, use its tag instead.

The [getting started guide](https://rizukirr.github.io/libterm-web/docs/getting-started/install) covers the rest, and the code is on [GitHub](https://github.com/rizukirr/libterm). If you like it, a star helps other people find it. If you think I measured something unfairly, [the benchmark](https://github.com/rizukirr/libterm-bench) is open, and I would like to hear about that even more.
