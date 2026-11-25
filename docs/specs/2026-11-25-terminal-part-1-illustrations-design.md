---
title: terminal-part-1-illustrations
date: 2026-11-25
status: approved
---

# terminal-part-1-illustrations: Design

## Problem

`src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md` explains four layered low-level systems concepts using text and code blocks alone: how a terminal emulator, terminal interface, and shell relate, how a pseudoterminal routes bytes through the kernel, how standard streams wire a process to a terminal, file, or pipe, and how raw bytes turn into characters, cursor moves, multi-cell Unicode, and ANSI colors. Readers have to assemble each mental model in their head, and the only diagram placeholder on line 82 is a broken 148x150 external GitHub asset.

## Goals

1. Four standalone dark-theme SVG diagrams exist under `public/images/notes/terminal/`: `terminal-emulator-shell.svg`, `tty-pty-flow.svg`, `standard-streams.svg`, and `byte-stream-and-escape.svg`. Each file parses as valid XML, declares explicit `width`, `height`, and `viewBox` attributes, uses the `#0B0F19` site background from `src/styles/tokens.css`, and converts cleanly to PNG with `rsvg-convert` exiting 0 with legible, non-overlapping text.
2. Each diagram accurately illustrates the exact concepts and examples from its section of `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md`:
   - `terminal-emulator-shell.svg` shows the user (keyboard and screen), terminal emulator (Kitty, Alacritty, Ghostty as presentation layer), terminal interface (`/dev/pts/3`), and shell or direct app (Bash, Zsh, Vim, htop) exchanging a typed `ls` command and rendered output.
   - `tty-pty-flow.svg` shows bidirectional byte flow across terminal emulator, PTY Master, OS kernel, PTY Slave (`/dev/pts/3`), and shell or TUI app, plus a second terminal writing `echo "Hello..." > /dev/pts/3` directly to the PTY slave device.
   - `standard-streams.svg` shows a process with file descriptors `0` (`stdin`), `1` (`stdout`), and `2` (`stderr`) across three connections: a terminal (`/dev/pts/3`, `isatty() == 1`), file redirection (`> output.txt`, `isatty() == 0`), and a pipe (`echo | cat`).
   - `byte-stream-and-escape.svg` shows how the terminal interprets raw bytes across three article examples: ASCII bytes plus carriage return `\r` (`0x0D`) causing `World` to overwrite `Hello`, UTF-8 byte counts versus screen cells (`A`, `中`, `🚀`), and ANSI escape bytes `\x1b[31mHello\x1b[0m` rendering `Hello` in red.
3. `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md` embeds all four diagrams using `<img width="..." height="..." alt="..." src="/images/notes/terminal/<name>.svg" loading="lazy" decoding="async" />` placed in their corresponding sections, replacing the 148x150 external `terminal-termina-emulator-shell` image on line 82 while leaving existing prose, code blocks, and the top cover image unchanged.
4. `npm test`, `npm run build`, and `npm run size` exit 0, and every `/images/notes/terminal/*.svg` path referenced in `part-1-what-exactly-is-a-terminal.md` exists in `dist/images/notes/terminal/`.

## Non-goals

- Rewriting or reorganizing the prose or C code samples in `part-1-what-exactly-is-a-terminal.md`.
- Replacing the top cover illustration (`cozy-terminal-night-study.png` / line 16) or changing site layout CSS in `src/pages/notes/[...slug].astro`.
- Adding interactive JavaScript diagrams, diagram libraries, or runtime dependencies.
- Illustrating future parts of the terminal series.

## Constraints

- Zero new runtime or dev dependencies (`package.json` stays unchanged).
- Page size budgets in `scripts/size.mjs` (30KB gzipped HTML, 6KB gzipped JS, 15KB gzipped CSS) must keep passing.
- Visual palette comes directly from `src/styles/tokens.css`: `#0B0F19` canvas, `#0F1422` surface panels, `#2A3150` borders, `#1E2437` highlight fills, `#D8D9F7` primary text, `#F1F5FF` headings, `#8C93BA` muted labels, `#7AA2F7` blue, `#38BDF8` cyan, `#8BD5A8` green, `#B49CF5` magenta, `#F2C47E` yellow, and `#F27A9B` red.
- External SVGs loaded through `<img>` cannot use the parent page's `@fontsource/jetbrains-mono` webfont, so every SVG uses `font-family="JetBrains Mono, ui-monospace, monospace"` with conservative character widths and generous padding inside boxes to avoid text clipping on any monospace fallback font.
- Every `<img>` tag includes descriptive `alt` text, explicit `width` and `height` matching the SVG `viewBox`, `loading="lazy"`, and `decoding="async"`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback recorded: we challenged generating painted raster artwork for each section and picked the smaller framing of four hand-crafted dark-theme SVG diagrams. Static SVGs sit higher on the laziness ladder (native image format, zero dependencies), guarantee exact spelling of technical tokens like `/dev/pts/3`, `STDOUT_FILENO`, `0x0D`, and `\x1b[31m`, stay crisp on any display density, and match the dark terminal aesthetic already shown on the monitor in the article's cover image.

We will place four standalone SVG files in `public/images/notes/terminal/` and embed them in `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md` using the same HTML `<img>` convention already used in `src/content/notes/using-audx-android-in-jetpack-compose.md`. Because `.prose :global(img)` in `src/pages/notes/[...slug].astro` already applies `display: block; max-width: 100%; height: auto;`, no CSS or Astro component changes are needed.

Each diagram uses a 960px wide coordinate system (`viewBox="0 0 960 <H>"`) with a rounded outer frame (`rx="12"`, `fill="#0B0F19"`, `stroke="#2A3150"`), a small terminal-style header bar naming the concept, color-coded rounded boxes for components, directional arrows with arrowhead markers, and monospace annotations. Placements in `src/content/notes/terminal/part-1-what-exactly-is-a-terminal.md`:

| Diagram | Placement in article | Dimensions |
|---|---|---|
| `terminal-emulator-shell.svg` | End of `### How do they work together?` (replaces line 82) | 960x390 |
| `tty-pty-flow.svg` | End of `### Talking directly to a PTY` (after line 176) | 960x470 |
| `standard-streams.svg` | End of `### Standard Streams Are Not Always Connected to a Terminal` (after line 318) | 960x490 |
| `byte-stream-and-escape.svg` | End of `### The Escape Character` (after line 530) | 960x540 |

## Alternatives considered

| Alternative | Trade-off |
|---|---|
| Inline `<svg>` blocks directly inside the markdown file | Inherits `@fontsource/jetbrains-mono` and CSS custom properties, but inflates the rendered HTML document against the 30KB gzipped HTML budget in `scripts/size.mjs` and clutters the markdown source. |
| Generated raster PNG or JPEG cards (like `using-audx-android-in-jetpack-compose`) | Richer painted look, but adds roughly 7MB of binary assets, risks garbled monospace literals like `\x1b[31m` or `0x48`, and cannot be cleanly edited in git diffs. |
| Three diagrams merging Terminal/Emulator/Shell with PTY flow | Fewer files, but forces high-level roles and low-level kernel Master/Slave routing plus direct `/dev/pts/3` writes into one crowded canvas. |

## Testing

1. Validate every SVG parses cleanly with Python's `xml.etree.ElementTree`, declares matching `width`, `height`, and `viewBox`, and renders with `rsvg-convert` exiting 0 to non-empty PNGs.
2. Visually inspect every rendered PNG to confirm clear contrast, crisp arrows, and zero overlapping or clipped text.
3. Run `npm test`, `npm run build`, and `npm run size` in the worktree and verify exit code 0.
4. Verify every `/images/notes/terminal/*.svg` path embedded in `part-1-what-exactly-is-a-terminal.md` exists in `dist/images/notes/terminal/`.

## Open questions

N/A: all questions were resolved through `decide` and remain open to user adjustment on the `repl` summary review before execution begins.
