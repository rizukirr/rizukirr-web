---
title: terminal-part-4-visuals
date: 2026-11-29
status: approved
---

# terminal-part-4-visuals: Design

## Problem

Part 4 of the terminal series (`src/content/notes/terminal/04-escape-sequence-part-3.md`, 4,233 lines across four major sections) relies on text-only ASCII box diagrams and flowcharts to explain cursor movement commands (`CUP`, `CHA`, `CUF`, `CR`), cursor caching, the `best_move()` optimizer, `struct out` paint cache, dual-buffer rendering, stale-cache desync, and gap merging. Readers need dark-theme terminal-style SVG visuals replacing the major ASCII diagrams just like Parts 1, 2, and 3.

## Goals

1. Eight standalone dark-theme SVG diagrams exist under `public/images/notes/terminal/` (`cup-cha-cuf-comparison.svg`, `cursor-cache-and-decision-tree.svg`, `three-builders-comparison.svg`, `best-move-optimizer-flow.svg`, `paint-cache-struct-and-runs.svg`, `render-pipeline-and-dual-buffers.svg`, `stale-cache-desync-and-buffering.svg`, `merged-runs-space-padding.svg`), each valid XML (`xmllint --noout` exits 0), rasterizable cleanly via `rsvg-convert`, sized to `width="960"` with explicit `viewBox`, `role="img"`, `aria-label`, `JetBrains Mono, ui-monospace, monospace` typography, terminal window chrome, `src/styles/tokens.css` colors, explicit `x` coordinates for aligned columns, and zero overlapping or clipped text when visually inspected as rendered PNGs.
2. Each SVG accurately reflects the exact sequences, coordinates, byte counts, and mental models in `src/content/notes/terminal/04-escape-sequence-part-3.md` (including Row 5 col 10 to 13 `CUP` 7B vs `CHA` 5B vs `CUF` 4B, `CUP` `ESC[40;13H` 8B vs `CHA` 5B vs `CUF` 4B, `best_move()` 6-step pipeline and `char **name` indirection and 45% savings, `struct out` paint cache with 6 runs, `64B` vs `58B` dual renderer with 14% move reduction, stale cache `(0,0)` sending `ESC[8C` from actual `(5,0)` to overshoot col 8 and hit col 13, and gap merging `17B -> 15B` / `58B -> 56B`).
3. `src/content/notes/terminal/04-escape-sequence-part-3.md` replaces the major ASCII diagram blocks with `<img width="960" height="..." alt="..." src="/images/notes/terminal/....svg" loading="lazy" decoding="async" />` in their exact sections without rewriting prose, C source listings, or markdown tables.
4. `npm run build`, `npm test`, and `npm run size` exit 0, and every image referenced in `04-escape-sequence-part-3.md` exists under `public/` with matching SVG dimensions.

## Non-goals

- Adding a new raster cover PNG or editing Parts 1, 2, or 3.
- Changing `draft: true` on `04-escape-sequence-part-3.md`.
- Rewriting C code examples, markdown tables, or prose outside the replaced ASCII diagram blocks.
- Adding npm dependencies or modifying Astro layouts and CSS.

## Constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of Parts 1 to 3 SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of consecutive spaces.
- Embed SVGs via lazy `<img>` tags so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback outcome: kept eight focused in-place SVGs across the four long H2 sections instead of collapsing everything into one or two summary graphics, because Part 4 spans 4,233 lines and each visual directly replaces the ASCII diagram where readers encounter that mechanism.

Create eight standalone 960px-wide dark-theme SVG diagrams in `public/images/notes/terminal/`:

1. `cup-cha-cuf-comparison.svg` (960x440), replacing lines 56-71 (and anchoring Section 1's `CUP`/`CHA`/`CUF` intro): Panel 1 shows Row 5 (`Col 1..13`) with cursor at col 10 and target at col 13 (`+3`). Panel 2 compares `CUP` (`ESC[5;13H`, 7B), `CHA` (`ESC[13G`, 5B), and `CUF` (`ESC[3C`, 4B) plus short defaults (`ESC[C`, `ESC[G`, `\r` 1B).
2. `cursor-cache-and-decision-tree.svg` (960x470), replacing lines 362-382 and lines 441-470: Panel 1 traces Renderer cursor cache `(9, 4)` -> emits `ESC[3C` -> Terminal advances 3 -> Renderer updates cache `(12, 4)` without querying. Panel 2 draws the decision tree for allowed commands (unknown or row change -> `CUP`, same cell -> `0B`, left -> `CUP`/`CHA`, right -> `CUP`/`CHA`/`CUF`).
3. `three-builders-comparison.svg` (960x440), replacing lines 752-764 and lines 1079-1095: Panel 1 dissects `CUP` (`ESC[40;13H`, 8B), `CHA` (`ESC[13G`, 5B), and `CUF` (`ESC[3C`, 4B) contrasting position (`x + 1 = 13`) against distance (`tx - cx = 3`). Panel 2 shows parallel `cup()`, `cha()`, and `cuf()` filling Buffers A, B, and C to measure and compare byte lengths.
4. `best-move-optimizer-flow.svg` (960x480), replacing lines 1487-1508 and lines 1525-1561 (plus lines 1647-1659 and 2550-2574): Panel 1 maps `best_move()` steps (same cell `0B`, `CUP` fallback, same-row guard, col 1 -> `CR` 1B, `CHA` candidate, `CUF` candidate when `tx > cx`, strict `<` tie-break favoring `CHA`). Panel 2 pairs `char **name` pointer-to-pointer indirection with build-all vs compute-cost-first optimizer cost comparison (45% savings across 8 test cases).
5. `paint-cache-struct-and-runs.svg` (960x450), replacing lines 2695-2713 and lines 2817-2832: Panel 1 renders the 6 character runs (`Title`, `12:00`, `a`, `b`, `c`, `done`) across Rows 1 to 5 with `{x, y, text}` positions. Panel 2 shows `struct out` containing `buf[512]`, `len`, and cursor cache `cx, cy` (initialized to `-1, -1` unknown, advancing `cx += strlen(s)` after text writes).
6. `render-pipeline-and-dual-buffers.svg` (960x460), replacing lines 3059-3091 and lines 3449-3468: Panel 1 traces the 5-step per-run render loop (`Next run` -> `Read cache` -> `best_move()` -> `Append move + update cache` -> `Append text + advance cx`). Panel 2 shows the dual-renderer comparison (`CUP only: 64 bytes` vs `best_move: 58 bytes`, 6B saved, 14% cursor-move reduction) sending only the smart buffer via one `write()`.
7. `stale-cache-desync-and-buffering.svg` (960x460), replacing lines 3957-3965 and lines 4001-4031: Panel 1 visualizes stale cache desync on Row 1 (`Title` advances actual cursor to col 5 while stale cache stays at col 0 -> wants col 8 -> sends `ESC[8C` -> lands on wrong col 13 `!`). Panel 2 contrasts renderer predicted state while buffering against terminal state replaying `CUP` and `"Title"` in order on `write()`.
8. `merged-runs-space-padding.svg` (960x360), replacing lines 3873-3891 and lines 4108-4117: Panel 1 shows why same-row runs save bytes while row changes fall back to `CUP`. Panel 2 contrasts separate runs (`ESC[3;1H` + `a` + `ESC[5G` + `b` + `ESC[9G` + `c` = 17B) with gap merging (`ESC[3;1H` + `"a   b   c"` = 15B, dropping full frame from 58B to 56B).

## Alternatives considered

- Replace only 2 or 3 ASCII diagrams with summary SVGs (laziest rung): leaves over a dozen text flowcharts and box diagrams unreplaced in a 4,233-line article.
- Inline `<svg>` inside markdown: inflates HTML size toward the 30KB gzipped budget and breaks consistency with Parts 1 to 3.

## Testing

- XML validation: `xmllint --noout` exits 0 on all 8 new SVGs.
- Visual PNG inspection: `rsvg-convert` renders all 8 SVGs to `/tmp/*.png` (exit 0) and each PNG is visually inspected with `read_file` for clean alignment and zero overlapping or clipped text.
- Reference and dimension check: every `/images/notes/terminal/*.svg` referenced in `04-escape-sequence-part-3.md` exists under `public/` with matching `width`, `height`, `viewBox`, `role`, and `aria-label`.
- Repo checks: `npm run build`, `npm test`, and `npm run size` exit 0.

## Open questions

N/A: all visual conventions, numbers, and placements are settled by Parts 1 to 3 and `04-escape-sequence-part-3.md`.
