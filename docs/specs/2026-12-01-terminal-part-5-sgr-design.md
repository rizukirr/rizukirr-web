---
title: terminal-part-5-sgr
date: 2026-12-01
status: approved
---

# terminal-part-5-sgr: Design

## Problem

Part 5 of the terminal series (`src/content/notes/terminal/05-escape-sequence-part-4.md`, titled `Escape Sequence [Part 4]`) is still a placeholder stub, while the author has raw learning notes covering Section 4 on SGR color codes (`ESC[...m`), SGR state persistence across cursor moves, why SGR state gates gap merging, and how `libterm` avoids sending redundant SGR sequences with spans and its SGR cache (`cur_fg`, `cur_bg`, `cur_attrs`). Readers need a finished blog post matching the voice, structure, and visual clarity of Parts 1 through 4, paired with standalone dark-theme terminal SVG diagrams so they can see each SGR rule and cache transition visually.

## Goals

1. `src/content/notes/terminal/05-escape-sequence-part-4.md` exists with valid Astro content frontmatter (`title: "Escape Sequence [Part 4]"`, `date: 2026-12-01`, `tag: ["terminal", "libterm", "c"]`, non-empty `summary`, `part: 5`, `draft: true`) and converts every concept, table, stream walkthrough, gap merging calculation, and `libterm` C code snippet from the user's Section 4 learning note into clear blog-post prose with sections for the core mental model and terms, SGR codes and color mode byte costs, SGR state persistence across cursor moves, gap merging color cost, `libterm` span splitting and SGR caching (`lt__render_run`, `lt__emit_sgr`, `0xFFFFFFFF` unknown sentinel), hands-on exercises (`Challenge yourself`), a wrap-up (`Putting it all together`), and `Further reading`.
2. Four standalone dark-theme SVG diagrams exist under `public/images/notes/terminal/` (`sgr-sequence-and-color-costs.svg`, `sgr-state-across-cursor-move.svg`, `sgr-gap-merging-cost.svg`, `libterm-sgr-span-cache.svg`), each valid XML (`xmllint --noout` exits 0), cleanly rasterizable with `rsvg-convert`, sized to `width="960"` with an explicit `viewBox`, `role="img"`, `aria-label`, `JetBrains Mono, ui-monospace, monospace` typography, terminal window chrome, colors from `src/styles/tokens.css`, explicit `x` coordinates for aligned columns, and zero clipped or overlapping text when inspected as rendered PNGs.
3. Each of the four SVGs is embedded in its matching section of `src/content/notes/terminal/05-escape-sequence-part-4.md` via `<img width="960" height="..." alt="..." src="/images/notes/terminal/....svg" loading="lazy" decoding="async" />` with `width` and `height` matching the SVG file, and zero references to missing image files.
4. `npm run build`, `npm test`, and `npm run size` all exit 0 inside the worktree.

## Non-goals

- Generating a raster anime cover illustration (`cozy-terminal-night-study-04.png`).
- Flipping `draft: true` to `draft: false` on `05-escape-sequence-part-4.md` or modifying Parts 1 through 4.
- Inventing unrelated C programs or modifying Astro layouts, styles, scripts, or dependencies.

## Constraints

- Zero new runtime or dev dependencies.
- Reuse the exact visual language of existing terminal series SVGs (`public/images/notes/terminal/*.svg`) and `src/styles/tokens.css` (`#0B0F19`, `#0F1422`, `#141A2B`, `#1E2437`, `#2A3150`, `#F1F5FF`, `#D8D9F7`, `#8C93BA`, `#38BDF8`, `#8BD5A8`, `#B49CF5`, `#F2C47E`, `#F27A9B`, `#7AA2F7`).
- Embed SVGs with lazy `<img>` tags rather than inline `<svg>` so HTML size stays inside the 30KB gzipped budget enforced by `scripts/size.mjs`.
- Use explicit `x` coordinates for aligned columns inside SVG `<text>` elements instead of space padding.
- Keep prose compliant with plain typography (no em dashes, en dashes, or prose semicolons, straight quotes only, sentence case headings, no bold label lists).
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback outcome: kept four focused section SVGs instead of collapsing all SGR concepts into one overview diagram, because the post teaches four distinct visual mental models and Parts 1 through 4 place each diagram directly beside the prose that explains it.

Create four standalone 960px-wide dark-theme SVG diagrams in `public/images/notes/terminal/` using the terminal window chrome (rounded border, header divider, three traffic-light circles, lowercase header title) established in Parts 1 through 4:

1. `sgr-sequence-and-color-costs.svg` (960x440): Panel 1 breaks down `ESC [ 1 ; 31 ; 44 m` into CSI introducer (`1B 5B`), left-to-right parameters (`1` bold on, `31` foreground red, `44` background blue), final byte `m`, and the rendered result preview (bold red text on blue). Panel 2 compares the byte cost of setting red foreground across three color modes (`ESC[31m` 5 bytes for 8-color, `ESC[38;5;196m` 11 bytes for 256-color palette, `ESC[38;2;255;0;0m` 17 bytes for 24-bit truecolor RGB) against a 4-byte `ESC[3C` cursor move to show why one truecolor switch costs more than three cursor moves.
2. `sgr-state-across-cursor-move.svg` (960x420): Traces the stream `ESC[31m  A  B  ESC[3C  C  ESC[0m  D` left to right across four synchronized lanes (Stream bytes, Active SGR setting, Terminal action, Screen output), highlighting with a visual state band that `red` passes straight through the 3-column cursor jump `ESC[3C` so `C` draws in red while the skipped cells stay untouched, until `ESC[0m` resets the setting to `default` for `D`.
3. `sgr-gap-merging-cost.svg` (960x460): Panel 1 draws the 5-cell row `a  .  .  .  b` where `a` and `b` changed (red) and the three middle dots did not change (default). Panel 2 contrasts Option A (cursor move: draw `a`, `ESC[3C` 4 bytes, draw `b`, zero color switches) against Option B (gap merge: draw `a`, `ESC[39m` 5 bytes, rewrite three dots 3 bytes, `ESC[31m` 5 bytes, draw `b`, 10 extra SGR bytes and 13 bytes for the gap), with a footer strip noting that merging only beats moving when the gap's cells already match the active SGR state.
4. `libterm-sgr-span-cache.svg` (960x480): Panel 1 traces `lt__render_run` over the 4-cell run `R R B B` starting with cached `cur_fg = red`: Pass 1 groups cells `0` and `1` into Span 1, hits the cache (`red == red`), emits no SGR, and writes `R R`. Pass 2 groups cells `2` and `3` into Span 2, misses the cache (`blue != red`), calls `lt__emit_sgr` to send `ESC[34m` (5 bytes), updates `cur_fg = blue`, and writes `B B`, producing `R R ESC[34m B B` (one SGR for four cells). Panel 2 summarizes two implementation details in side-by-side cards: `lt__emit_sgr` delta emission (emit only changed fields, except turning an attribute off emits `0` reset then reapplies) and the `0xFFFFFFFF` unknown cache sentinel after `lt_invalidate` and `lt__present_abort` (matching `cur_x = -1`).

Then write `src/content/notes/terminal/05-escape-sequence-part-4.md`, expanding the learning note into the author's clear teaching blog style and embedding all four SVGs in their matching sections.

## Alternatives considered

- Convert the learning note using only ASCII diagrams and one summary SVG (laziest rung): leaves readers without the visual color coding, byte cards, and state lanes that define Parts 1 through 4.
- Embed inline `<svg>` blocks directly inside the markdown: risks the 30KB gzipped HTML budget enforced by `scripts/size.mjs` and diverges from the static `<img>` pattern used across the terminal series.

## Testing

- XML validation: `xmllint --noout` exits 0 on all four SVG files.
- Visual PNG inspection: `rsvg-convert` renders each SVG to `/tmp/verify-sgr-*.png` (exit 0) and every rendered PNG is inspected with `read_file` to verify alignment, readability, and zero clipped or overlapping elements.
- Markdown and asset check: `src/content/notes/terminal/05-escape-sequence-part-4.md` references all four SVGs with matching `width` and `height` attributes, every referenced file exists under `public/images/notes/terminal/`, and the markdown passes Astro's content schema check.
- Repo checks: `npm run build`, `npm test`, and `npm run size` all exit 0.

## Open questions

N/A: all visual conventions, color tokens, frontmatter fields, and technical contents are settled by the user's learning note and Parts 1 through 4.
