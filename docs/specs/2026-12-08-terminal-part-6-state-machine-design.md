---
title: terminal-part-6-state-machine
date: 2026-12-08
status: approved
---

# terminal-part-6-state-machine: Design

## Problem

Part 6 of the terminal series (`src/content/notes/terminal/06-terminal-as-state-machine.md`, titled `Terminal as state machine`) is currently a placeholder stub with an empty `summary`. The author has learning notes explaining how a terminal behaves as a small state machine (`x`, `y`, `fg`, `bg`), which inputs change position versus color versus both, a step-by-step stream trace (`ESC[2;3H ESC[31m Hi ESC[5G ESC[0m !`) revealing no-op moves and full resets, a prediction puzzle (`ESC[1;1H ESC[32m OK ESC[3C ESC[39m X`), and a 60-line C mini-emulator (`c2_s1_ex1.c`) that checks the mental model directly against a real terminal. Readers need a clear blog post with a concise frontmatter description and clean, low-text flow visuals matching the series style.

## Goals

1. `src/content/notes/terminal/06-terminal-as-state-machine.md` exists with complete frontmatter (`title: "Terminal as state machine"`, `date: 2026-12-08`, `tag: ["terminal", "libterm", "c"]`, non-empty `summary`, `part: 6`, `draft: true`) and converts every concept, table, prediction puzzle, and C code listing from the user's note into clear blog prose with zero unexplained internal `libterm` symbol names (`lt__`, `lt_present`, `output.c`), ending with `## Putting it all together` and `## Further reading` at the very bottom.
2. Three standalone dark-theme, low-text flow SVG diagrams exist under `public/images/notes/terminal/` (`state-machine-input-transitions.svg` 960x430, `state-machine-stream-trace.svg` 960x460, `mini-emulator-feed-dispatch.svg` 960x480), each valid XML (`xmllint --noout` exits 0), cleanly rasterizable with `rsvg-convert`, visually verified via `read_file` with zero clipped or overlapping text, using `JetBrains Mono` typography, terminal window chrome, `src/styles/tokens.css` colors, `role="img"`, `aria-label`, and zero internal `libterm` symbol names.
3. All three SVGs are embedded in their matching sections of `src/content/notes/terminal/06-terminal-as-state-machine.md` via lazy `<img>` tags with exact matching `width` and `height` attributes, and the standalone C listing (`c2_s1_ex1.c`) extracted from the article compiles with zero warnings under `cc -std=c11 -Wall -Wextra` and produces the exact claimed emulator output.
4. `ASTRO_TELEMETRY_DISABLED=1 npm run build` and `npm test` exit 0 inside the worktree.

## Non-goals

- Generating a raster anime cover illustration (`cozy-terminal-night-study-05.png`).
- Flipping `draft: true` to `draft: false` on `06-terminal-as-state-machine.md` or modifying Parts 1 through 5.
- Adding npm dependencies or modifying Astro layouts, styles, or scripts.

## Constraints

- Zero new runtime or dev dependencies.
- Reuse the `src/styles/tokens.css` dark palette and arrow-driven, low-text flow style established in Part 5.
- Never mention internal `libterm` symbol names (`lt__`, `lt_present`, `output.c`) in prose, code comments, or diagrams (frontmatter `tag` stays `["terminal", "libterm", "c"]`).
- Keep `## Further reading` as the final H2 section of the article.
- Keep prose compliant with plain typography (no em dashes, en dashes, spaced dashes, or prose semicolons, straight quotes only, sentence case headings, no bold label lists).
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback outcome: kept three focused flow diagrams rather than merging everything into one graphic, because the article teaches three distinct visual mental models (the state-machine transition hub, the step-by-step state register trace, and the `feed()` byte-dispatch flowchart plus output verification) and placing one diagram per concept keeps every diagram airy and scannable.

Create three standalone 960px-wide flow SVGs in `public/images/notes/terminal/`:

1. `state-machine-input-transitions.svg` (960x430): Visual state-machine hub placing the 4-register terminal state `(x, y, fg, bg)` at center-right, fed by three color-coded input flow lanes on the left: cursor moves (`\r`, `CUP`, `CHA`, `CUF`) updating ONLY `(x, y)` (cyan), `SGR` updating ONLY `(fg, bg)` (yellow), and printable bytes reading `(fg, bg)` to draw at `(x, y)` AND advancing `x + 1` (green), plus a compact bottom mirror strip showing how a renderer's cache copies `(x, y, fg, bg)`.
2. `state-machine-stream-trace.svg` (960x460): Visual register-evolution flow across `ESC[2;3H -> ESC[31m -> H -> i -> ESC[5G -> ESC[0m -> !`, tracking `x`, `y`, `fg`, `bg` from `?` at each step, highlighting `ESC[5G` with a dashed `no-op (already x=4)` callout and `ESC[0m` resetting both `fg` and `bg` at once, feeding into a crisp mini terminal cell strip showing red `H i` at `(2,1)`, `(3,1)` and default `!` at `(4,1)`.
3. `mini-emulator-feed-dispatch.svg` (960x480): Panel 1 draws a clean flowchart of `feed()` dispatching each incoming byte (`\r` -> `x = 0`, `ESC [` -> digit parser `p = p*10 + d` -> `csi()` switch on `H/G/C` vs `m -> sgr()`, printable -> `draw()`). Panel 2 visually pairs the real terminal output (`OK   X`) with the emulator's cell + fg map (`|OK   X...|  22...`, `cursor (6, 0) fg -1 bg -1`) via a green `match!` check.

Then write `src/content/notes/terminal/06-terminal-as-state-machine.md`, expanding the learning note into clear teaching prose with the frontmatter `summary`, bridging from Part 5 (`/blog/terminal/05-escape-sequence-part-4/`), embedding all three SVGs, including the prediction puzzle and complete `c2_s1_ex1.c` exercise, and ending with `## Putting it all together` and `## Further reading`.

## Alternatives considered

- One combined overview SVG (laziest rung): would cram input rules, a 7-step trace, and a C parser flowchart into one crowded canvas, defeating the low-text flow style.
- Inline `<svg>` inside the markdown: risks the 30KB gzipped HTML budget and diverges from the static `<img>` pattern across Parts 1 through 5.

## Testing

- XML validation: `xmllint --noout` exits 0 on all 3 SVGs.
- Visual PNG inspection: `rsvg-convert` renders all 3 SVGs to `/tmp/verify-c2-*.png` (exit 0) and every PNG is visually inspected via `read_file` for clean alignment and zero clipped or overlapping text.
- C listing check: extracting `c2_s1_ex1.c` from `06-terminal-as-state-machine.md` compiles with `cc -std=c11 -Wall -Wextra` (exit 0) and outputs the exact expected screen/color map and `cursor (6, 0)  fg -1  bg -1`.
- Article and asset checks: zero internal `libterm` symbol references outside frontmatter `tag`, `## Further reading` is the final H2, all 3 SVGs exist with matching dimensions, and plain typography checks pass.
- Repo checks: `ASTRO_TELEMETRY_DISABLED=1 npm run build` and `npm test` exit 0 inside the worktree.

## Open questions

N/A: all content, visual style, frontmatter fields, and naming rules are settled by the user's learning note and preferences established in this session.
