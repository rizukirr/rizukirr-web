---
title: terminal-part-3-visuals
date: 2026-11-28
status: approved
---

# terminal-part-3-visuals: Design

## Problem

Part 3 of the terminal series (`src/content/notes/terminal/03-escape-sequence-part-2.md`) still has a placeholder `Intro paragraph.` on line 10, a broken cover image `src` on line 13 (`/images/notes/terminal/cozy-escape-sequence-night-study-02.png` instead of the existing `/images/notes/terminal/cozy-terminal-night-study-02.png`), and seven major box-drawing and flowchart ASCII diagrams spread across its four sections. Readers need an introduction matching Parts 1 and 2, a working cover image, and dark-theme terminal-style SVG diagrams replacing the ASCII diagrams just like Parts 1 and 2.

## Goals

1. `src/content/notes/terminal/03-escape-sequence-part-2.md` replaces `Intro paragraph.` (line 10) with a clear introduction bridging from Part 2 (`/blog/terminal/02-escape-sequences/`) to Part 3's four sections, and fixes line 13's cover image `src` to `/images/notes/terminal/cozy-terminal-night-study-02.png`.
2. Seven standalone dark-theme SVG diagrams exist under `public/images/notes/terminal/` (`csi-three-part-structure.svg`, `cup-coordinate-grid.svg`, `reserve-write-commit.svg`, `write-uint-digit-extraction.svg`, `cup-default-omission.svg`, `frame-direct-buffer-write.svg`, `absolute-vs-relative-cursor.svg`), each valid XML (`xmllint --noout` exits 0), rasterizable cleanly via `rsvg-convert`, sized to `width="960"` with explicit `viewBox`, `role="img"`, `aria-label`, `JetBrains Mono, ui-monospace, monospace` typography, terminal window chrome, `src/styles/tokens.css` colors, explicit `x` coordinates for tabular columns (no reliance on SVG space padding), and zero clipped or overlapping text when visually inspected as rendered PNGs.
3. Each SVG accurately replaces its corresponding ASCII diagram block in `src/content/notes/terminal/03-escape-sequence-part-2.md` via `<img width="960" height="..." alt="..." src="/images/notes/terminal/....svg" loading="lazy" decoding="async" />` without breaking surrounding prose, C code samples, or markdown tables.
4. `npm run build`, `npm test`, and `npm run size` all exit 0 with every image referenced in `03-escape-sequence-part-2.md` existing under `public/` with matching dimensions.

## Non-goals

- Rewriting the technical prose, C source listings, or markdown tables outside the intro, cover image `src`, and replaced ASCII diagram blocks.
- Changing `draft: true` on `03-escape-sequence-part-2.md` or modifying Parts 1 and 2.
- Adding npm dependencies or modifying Astro layouts and CSS.

## Constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Part 1 and Part 2 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of consecutive spaces.
- Embed SVGs via lazy `<img>` tags so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback outcome: kept seven focused in-place SVGs instead of collapsing the 2151-line article into one or two combined graphics, because each ASCII diagram sits directly beside the prose that explains it and replacing them in place keeps every section visual and readable.

Create seven standalone 960px-wide dark-theme SVG diagrams in `public/images/notes/terminal/`:

1. `csi-three-part-structure.svg` (960x420), replacing lines 51-59: Panel 1 breaks `ESC [ 1 0 ; 6 H` (`1B 5B | 31 30 3B 36 | 48`) into Introducer (2 bytes), Parameters (4 bytes), and Final byte (1 byte) = 7 bytes. Panel 2 shows the CSI byte-range map (`0x30-0x3F` parameter bytes, `0x20-0x2F` intermediate bytes, `0x40-0x7E` final byte) so readers see how the terminal detects sequence completion.
2. `cup-coordinate-grid.svg` (960x450), replacing lines 159-174: Left panel draws a crisp 10-row by 6-column 1-based terminal grid (`Row 1..10`, `Col 1..6`) with the highlighted cursor at `(Row 10, Col 6)`. Right panel maps C's zero-based `(x = 5, y = 9)` to one-based `(row = y + 1 = 10, col = x + 1 = 6)` and the resulting `ESC[10;6H` bytes.
3. `reserve-write-commit.svg` (960x440), replacing lines 526-538: Panel 1 shows the 24-byte worst-case CUP budget (`2 + 10 + 1 + 10 + 1 = 24 bytes`). Panel 2 traces the three steps: Reserve 24 bytes -> Write 7 bytes (`1B 5B 31 30 3B 36 48` = `ESC[10;6H`) -> Commit `len += 7`, leaving 17 bytes ready for the next instruction.
4. `write-uint-digit-extraction.svg` (960x460), replacing lines 679-693 (and simplifying the redundant ASCII box copies at lines 748-770): Panel 1 traces `120 -> %10 = 0 ('0'), /10 = 12 -> %10 = 2 ('2'), /10 = 1 -> %10 = 1 ('1'), /10 = 0 (stop)`. Panel 2 shows reversing `tmp[0..2] = ['0', '2', '1']` into `buf[0..2] = ['1', '2', '0']` (`0x31 0x32 0x30`, returns `3`, no null terminator).
5. `cup-default-omission.svg` (960x460), replacing lines 1096-1126: Compares full versus short CUP byte-by-byte across all four cases (`ESC[1;1H` -> `ESC[H]` 6B to 3B, `ESC[10;1H` -> `ESC[10H]` 7B to 5B, `ESC[1;6H` -> `ESC[;6H]` 6B to 5B keeping `;`, and `ESC[10;6H]` 7B to 7B) with a total savings bar (`26B -> 20B`, `6 bytes saved`, `23.1%`).
6. `frame-direct-buffer-write.svg` (960x480), replacing lines 1750-1774 (and visualizing the 10x5 `X` frame from lines 1578-1587): Panel 1 shows the 10x5 five-`X` frame alongside the `47B` vs `39B` (`17.02%`) byte comparison. Panel 2 traces `put_move(&shrt, cup_short, 0, 0)` writing `ESC[H` directly at `o->buf + 4` and advancing `len` from `4` to `7` with zero intermediate copy.
7. `absolute-vs-relative-cursor.svg` (960x340), replacing lines 2078-2085: Shows Row 5 (`X ▮ . . . . . . . .`) with cursor at column 2 after drawing `X` at column 1, jumping 8 columns right to column 10, contrasting `ESC[5;10H` (7 bytes, absolute, stateless) against `ESC[8C` (4 bytes, relative, requires cursor tracking).

## Alternatives considered

- Keep ASCII diagrams and only add 2 summary SVGs (laziest rung): leaves the 7 ASCII box-drawing diagrams in place, contradicting the request to convert them into proper visuals like Parts 1 and 2.
- Inline `<svg>` directly inside the markdown file: bloats HTML size and diverges from Part 1 and Part 2's static `<img>` pattern.

## Testing

- XML validation: `xmllint --noout` exits 0 on all 7 new SVGs.
- Visual PNG inspection: `rsvg-convert` renders all 7 SVGs to `/tmp/verify-*.png` (exit 0) and each PNG is visually inspected with `read_file` for alignment, readability, and zero overlapping or clipped text.
- Reference and dimension check: every image referenced in `03-escape-sequence-part-2.md` (1 cover PNG + 7 SVGs) exists under `public/` with matching `width` and `height` attributes.
- Repo checks: `npm run build`, `npm test`, and `npm run size` exit 0.

## Open questions

N/A: all visual conventions, palette tokens, and article sections are settled by Parts 1 and 2 and `03-escape-sequence-part-2.md`.
