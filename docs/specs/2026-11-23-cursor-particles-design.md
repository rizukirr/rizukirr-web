---
title: cursor-particles
date: 2026-11-23
status: approved
---

# Cursor particles: design

## Problem

The landing page on `/` has a static dark background behind the manual page and panes. The user wants an interactive cursor-reactive background effect on the landing page that combines a terminal hacker aesthetic with the floating cursor-responsive particle feel of the Antigravity landing page, without breaking readability, accessibility, or the site's 6KB JavaScript budget.

## Goals

1. The landing page renders a decorative background particle canvas behind foreground content on `/` only. Check: `dist/index.html` contains a `<canvas>` element with `aria-hidden="true"` and `data-cursor-field`, and `dist/notes/index.html` does not contain `data-cursor-field`.
2. Terminal-glyph particles drift across the viewport, wrap cleanly at the edges, and react to pointer movement with proximity energy, repulsion, tangential swirl, pointer wake, and glyph scrambling near the cursor. Check: unit tests in `src/lib/particles.test.ts` pass and cover area-scaled particle count, initial bounds, ambient drift and edge wrapping, cursor repulsion and swirl, energy rise and decay, glyph mutation near the cursor, frame delta clamping, and viewport resize rescaling.
3. Foreground text, links, and controls stay above and interactive over the canvas, and the effect respects accessibility and performance guards. Check: the canvas uses `pointer-events: none` at `z-index: 0` while `main` and `.pager` sit at `z-index: 1` (and `.bar` stays at `z-index: 10`), `prefers-reduced-motion: reduce` hides the canvas and skips animation, hidden tabs pause the loop on `visibilitychange`, and touch pointers do not trigger cursor tracking.
4. Existing site quality gates remain green with zero new dependencies. Check: `npm test`, `npm run build`, and `npm run size` all exit 0 (keeping `dist/index.html` under 30KB HTML, 6KB JS, and 15KB CSS gzipped), and `package.json` dependencies are unchanged.

## Non-goals

- Adding the particle effect to `/notes` or individual post pages, where long-form reading stays distraction-free.
- Adding WebGL, Three.js, or any third-party particle library.
- Adding a user toggle control or settings panel for the background effect.
- Adding click-to-spawn bursts, sound effects, or custom OS cursor replacement.

## Constraints

- Astro 7 static output, TypeScript strict (`astro/tsconfigs/strict`), plain `<script>` tags, no UI framework, and no new runtime or dev dependencies.
- Colours come from CSS custom properties in `src/styles/tokens.css` (`--dim` at rest, `--cyan`, `--blue`, `--green`, and `--magenta` when energized near the cursor) and glyphs render in `var(--font)` (JetBrains Mono).
- Post-build size budgets enforced by `scripts/size.mjs`: 30KB HTML, 6KB JS, 15KB CSS gzipped per page.
- Graceful degradation with JavaScript disabled: the empty `<canvas aria-hidden="true">` causes zero layout shift and leaves all content usable.
- Under `prefers-reduced-motion: reduce`, the canvas does not animate and is hidden via CSS.
- Commit messages carry no `Co-Authored-By` or other attribution trailer.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

## Approach

Pushback challenged whether a static CSS radial cursor spotlight over a fixed ASCII pattern would be simpler than a canvas particle loop. We kept the Canvas 2D particle simulation because a static spotlight cannot drift or react per particle like the Antigravity landing page, while a zero-dependency Canvas 2D loop stays well inside the 6KB JS budget.

We split the feature into three focused units following the codebase's existing `src/lib` + `src/scripts` + `src/components` architecture:

1. `src/lib/particles.ts` holds pure simulation logic with zero DOM dependencies: terminal glyph table (`0`, `1`, `$`, `>`, `_`, `/`, `*`, `+`, `:`, `#`, `~`, `^`, `[`, `]`, `{`, `}`, `x`, `f`, `.`), `particleCount()` area scaling capped at 90 particles, `createField()` initialization, `stepField()` physics (ambient drift, exponential damping, radial cursor repulsion, tangential orbital swirl, pointer wake, energy rise and decay, probabilistic glyph mutation near the cursor, `dt` clamping at 0.05s, and modulo edge wrapping), and `resizeField()` proportional rescaling.
2. `src/scripts/particles.ts` holds `initCursorField(canvas)`: reads theme tokens from `getComputedStyle(document.documentElement)`, manages HiDPI canvas sizing (DPR capped at 2) on resize, tracks non-touch `pointermove`, `pointerleave`, and `blur`, pauses on `document.hidden` and `prefers-reduced-motion: reduce`, renders crisp monospace glyphs with muted base opacity (`0.09` to `0.17`) rising up to `0.69` in accent colours near the pointer, and returns a cleanup callback. If `getContext("2d")` returns null, it exits cleanly without throwing.
3. `src/components/CursorField.astro` renders `<canvas class="cursor-field" aria-hidden="true" data-cursor-field></canvas>` fixed to the viewport at `z-index: 0` with `pointer-events: none` and mounts `initCursorField`. `src/layouts/Terminal.astro` adds a `<slot name="backdrop" />` before `<TmuxBar>`, `src/styles/base.css` places `main` at `position: relative; z-index: 1`, `src/components/Pager.astro` places `.pager` at `position: relative; z-index: 1`, and `src/pages/index.astro` mounts `<CursorField slot="backdrop" />`.

## Alternatives considered

- CSS custom-property cursor spotlight over a static SVG or CSS repeating ASCII pattern (laziest rung): requires only ~10 lines of JS and no animation loop, but characters sit frozen on a grid and cannot drift or physically react to cursor velocity and position like the Antigravity landing page.
- WebGL or Three.js particle shader: supports thousands of particles and custom bloom, but violates the zero-new-dependency constraint and 6KB JS budget, and raw WebGL glyph atlas rendering adds disproportionate complexity for at most 90 particles.

## Testing

- `npx vitest run src/lib/particles.test.ts` verifies area-scaled count, initialization bounds, ambient drift and wrapping, cursor repulsion/swirl/energy, energy decay, glyph mutation near the cursor, large `dt` clamping, and resize rescaling.
- `npm test` verifies all existing and new unit tests pass.
- `npm run build` (`astro check && astro build`) verifies strict TypeScript checks and static site generation.
- `npm run size` verifies every built page stays within the HTML, JS, and CSS gzipped budgets.
- HTML output checks verify `data-cursor-field` is present in `dist/index.html` and absent from `dist/notes/index.html`.

## Open questions

N/A: all visual style, placement, accessibility, and budget questions are settled for this run.
