---
title: terminal-part-2-diagrams
date: 2026-11-27
status: approved
---

# terminal-part-2-diagrams: Design

## Problem

Part 2 of the terminal series (`src/content/notes/terminal/02-escape-sequences.md`) explains four low-level mechanisms using prose, hex dumps, and small ASCII blocks: how a terminal parses CSI sequences while maintaining cursor and parser state, how `ex1.c` produces one 25-byte stream whose adjacent `0x48` bytes have different roles when viewed directly versus through `xxd`, how the OS terminal driver translates `0x0A` to `0x0D 0x0A` compared to raw line feed and piped output, and how output buffering collapses six `write()` system calls into one while keeping `stdout` and `stderr` separate. Readers need visual diagrams matching Part 1 (`01-what-exactly-is-a-terminal.md`) so they can picture each byte flow and state transition at a glance.

## Goals

1. Four standalone dark-theme SVG diagrams exist under `public/images/notes/terminal/` (`csi-parser-and-cursor.svg`, `ex1-stream-and-xxd.svg`, `cr-lf-driver-translation.svg`, `output-buffering-syscalls.svg`), each valid XML (`xmllint --noout` exits 0), rasterizable cleanly via `rsvg-convert`, sized to `width="960"` with explicit `viewBox`, `role="img"`, `aria-label`, `JetBrains Mono, ui-monospace, monospace` typography, terminal window chrome, and colors from `src/styles/tokens.css`, with zero clipped or overlapping text or arrows when visually inspected as rendered PNGs.
2. Each diagram accurately depicts the exact byte values, escape sequences, screen results, and concepts taught in its section of `src/content/notes/terminal/02-escape-sequences.md` (including `1B 5B 33 3B 34 48`, `H i ESC[1;1H !` to `!i`, `ex1.c` 25 bytes with adjacent `48 48`, `ex2.c` `Hello\rJ\nworld` with `0A` to `0D 0A` driver translation versus disabled translation `Jello` / ` world` versus `| xxd`, and `buffer.c` 6 `write()` calls versus `buf[256]` 1 `write()` call of 25 bytes with `stdout` piped to `xxd` and `stderr` to terminal).
3. `src/content/notes/terminal/02-escape-sequences.md` embeds all four SVGs via `<img width="960" height="..." alt="..." src="/images/notes/terminal/....svg" loading="lazy" decoding="async" />` in their corresponding sections without altering existing prose, tables, or code blocks.
4. The site passes `npm run build`, `npm test`, and `npm run size` (preserving the 30KB gzipped HTML budget) with zero errors.

## Non-goals

- Rewriting or editing existing prose, C code samples, or tables in `src/content/notes/terminal/02-escape-sequences.md`.
- Changing `draft: true` on `02-escape-sequences.md` or modifying `01-what-exactly-is-a-terminal.md`.
- Modifying Astro layouts, components, CSS, or adding npm dependencies or a diagram build tool.
- Creating raster cover art (PNG/WebP).

## Constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Part 1 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css` (`#0B0F19`, `#0F1422`, `#1E2437`, `#2A3150`, `#F1F5FF`, `#D8D9F7`, `#8C93BA`, `#38BDF8`, `#8BD5A8`, `#B49CF5`, `#F2C47E`, `#F27A9B`, `#7AA2F7`).
- Embed SVGs with `<img>` tags rather than inline `<svg>` so HTML size stays well inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback outcome: kept four focused section diagrams instead of combining everything into one overview graphic, because each H2 section introduces a separate mental model and Part 1 uses four section diagrams in the same 1-per-section rhythm.

Create four standalone 960px-wide SVG files in `public/images/notes/terminal/` using the terminal window frame (rounded border, header divider, three traffic-light circles, lowercase header title) established in Part 1:

1. `csi-parser-and-cursor.svg` (960x480), placed in `## how a terminal reads your output` after line 119: Panel 1 breaks down `ESC [ 3 ; 4 H` (`1B 5B 33 3B 34 48`) into CSI introducer, ASCII digit parameters, separator, and final byte `48` (`H` as instruction, not text). Panel 2 traces the stream `H i ESC[1;1H !` across parser state, cursor coordinates, and a 4-cell screen grid to show cursor advance, non-erasing jump back to `(1, 1)`, overwrite producing `!i`, and that write boundaries do not split sequences.
2. `ex1-stream-and-xxd.svg` (960x480), placed in `## Watching a byte stream draw` after line 223: Panel 1 shows six `printf()` calls merging into one continuous 25-byte stream (`1B 5B 32 4A`, `1B 5B 31 3B 31 48`, `48 69`, `1B 5B 31 3B 31 48`, `21`, `1B 5B 33 3B 31 48`) with a callout zooming in on the two adjacent `48` bytes (first closes `ESC[1;1H` in CSI state, second draws `H` in text state). Panel 2 branches the same stream into `./ex1` (terminal emulator interprets and draws `!i`, cursor at row 3 col 1) and `./ex1 | xxd` (pipe bypasses terminal interpretation and prints raw hex offsets `00000000` and `00000010`).
3. `cr-lf-driver-translation.svg` (960x500), placed in `## Moving the cursor with a single byte` after line 326: Panel 1 compares `0D` (`\r`, col 1 same row) and `0A` (`\n`, down 1 row same col) alongside `ex2.c` writing `Hello`, `0D`, `J`, `0A`, `world` (leaving cursor at col 2 after `J`). Panel 2 shows the three destinations for that single `0A` byte: OS terminal driver translation ON (`0A` becomes `0D 0A`, rendering `Jello` and `world` at col 1), translation OFF (raw `0A` keeps col 2, rendering `Jello` and ` world`), and `./ex2 | xxd` (pipe bypasses driver, hex dump shows single `0a`).
4. `output-buffering-syscalls.svg` (960x490), placed in `## Buffering and Counting Bytes` after line 545: Panel 1 contrasts unbuffered output (6 `write()` syscalls totaling 25 bytes) with `buffer.c` (`put()` appending into `buf[256]` up to `len = 25`, then 1 `write()` syscall sending 25 bytes). Panel 2 traces `./buffer | xxd` splitting fd 1 (`stdout`, 25 raw bytes into `xxd`) and fd 2 (`stderr`, `buffered 25 bytes, write sent 25` to terminal) plus a bottom takeaway comparing bytes sent (25 vs 25) against `write()` calls (6 vs 1).

## Alternatives considered

- Expand inline ASCII art blocks inside `02-escape-sequences.md` (laziest rung): adds zero files, but cannot deliver visual diagrams matching Part 1's dark-theme colored SVG boxes, arrows, byte cards, and screen previews.
- Inline `<svg>` or Astro/MDX diagram components: allows referencing CSS custom properties directly, but adds markdown-to-MDX migration overhead, risks the 30KB gzipped HTML budget, and diverges from Part 1's static `<img>` pattern.

## Testing

- XML validation: `xmllint --noout` on every new SVG file exits 0.
- Visual rendering check: `rsvg-convert` renders each SVG to a PNG in `/tmp` with exit code 0, and each PNG is inspected visually with `read_file` to verify alignment, readability, and zero overlapping or clipped text.
- Markdown reference check: every `/images/notes/terminal/*.svg` referenced in `src/content/notes/terminal/02-escape-sequences.md` exists under `public/` with matching `width` and `height` attributes.
- Repo checks: `npm run build`, `npm test`, and `npm run size` all exit 0.

## Open questions

N/A: all design questions are settled by Part 1's established SVG conventions and `02-escape-sequences.md`.
