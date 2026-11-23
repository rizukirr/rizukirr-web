# Cursor particles: implementation plan

**Spec:** docs/specs/2026-11-23-cursor-particles-design.md
**Goal:** Add a subtle, cursor-reactive terminal-glyph particle field behind the landing page on `/` while staying within the site's 6KB JS budget and accessibility constraints.
**Architecture:** A pure TypeScript particle simulation in `src/lib/particles.ts` (covered by Vitest) drives a thin Canvas 2D controller in `src/scripts/particles.ts`, mounted via `src/components/CursorField.astro` into a named `backdrop` slot in `src/layouts/Terminal.astro` used only by `src/pages/index.astro`.

## Global constraints

- Astro 7 static output, TypeScript strict (`astro/tsconfigs/strict`), plain `<script>` tags, no UI framework, and no new runtime or dev dependencies.
- Colours come from CSS custom properties in `src/styles/tokens.css` (`--dim`, `--cyan`, `--blue`, `--green`, `--magenta`) and glyphs render in `var(--font)` (JetBrains Mono).
- Post-build size budgets enforced by `scripts/size.mjs`: 30KB HTML, 6KB JS, 15KB CSS gzipped per page.
- Graceful degradation with JavaScript disabled: empty `<canvas aria-hidden="true">` causes zero layout shift.
- Under `prefers-reduced-motion: reduce`, the canvas does not animate and is hidden via CSS.
- Commit messages carry no `Co-Authored-By` or other attribution trailer.
- Run limits: at most 3 verify rounds, at most $0 on paid runs.

### Task 1: Add pure particle simulation and unit tests → verify: `npx vitest run src/lib/particles.test.ts` exits 0 and `npm run build` exits 0

**Blocked by:** none

**Files:**
- Create: `src/lib/particles.ts`
- Create: `src/lib/particles.test.ts`

- [x] Step 1: Write `src/lib/particles.ts`:

```ts
export const GLYPHS = [
  "0", "1", "$", ">", "_", "/", "*", "+", ":", "#", "~", "^", "[", "]", "{", "}", "x", "f", ".",
] as const

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  baseVx: number
  baseVy: number
  glyph: number
  size: number
  baseAlpha: number
  tone: number
  energy: number
}

export interface Pointer {
  x: number
  y: number
  vx: number
  vy: number
  active: boolean
}

export interface FieldConfig {
  radius: number
  repel: number
  swirl: number
  wake: number
  damping: number
  baseSpeed: number
  minParticles: number
  maxParticles: number
  cellArea: number
  margin: number
  mutateRate: number
}

export const DEFAULT_CONFIG: FieldConfig = {
  radius: 170,
  repel: 220,
  swirl: 130,
  wake: 0.22,
  damping: 3.4,
  baseSpeed: 16,
  minParticles: 16,
  maxParticles: 90,
  cellArea: 18000,
  margin: 24,
  mutateRate: 3.2,
}

export function particleCount(width: number, height: number, cfg: FieldConfig = DEFAULT_CONFIG): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 0
  const scaled = Math.floor((width * height) / cfg.cellArea)
  return Math.max(cfg.minParticles, Math.min(cfg.maxParticles, scaled))
}

function makeParticle(width: number, height: number, rand: () => number, cfg: FieldConfig): Particle {
  const angle = rand() * Math.PI * 2
  const speed = cfg.baseSpeed * (0.45 + rand() * 0.9)
  return {
    x: rand() * width,
    y: rand() * height,
    vx: 0,
    vy: 0,
    baseVx: Math.cos(angle) * speed,
    baseVy: Math.sin(angle) * speed,
    glyph: Math.floor(rand() * GLYPHS.length),
    size: 11 + Math.floor(rand() * 5),
    baseAlpha: 0.09 + rand() * 0.08,
    tone: Math.floor(rand() * 4),
    energy: 0,
  }
}

export function createField(
  width: number,
  height: number,
  rand: () => number = Math.random,
  cfg: FieldConfig = DEFAULT_CONFIG,
): Particle[] {
  const count = particleCount(width, height, cfg)
  const list: Particle[] = []
  for (let i = 0; i < count; i++) list.push(makeParticle(width, height, rand, cfg))
  return list
}

function wrap(value: number, span: number, margin: number): number {
  return ((((value + margin) % span) + span) % span) - margin
}

export function stepField(
  particles: Particle[],
  pointer: Pointer,
  width: number,
  height: number,
  dt: number,
  rand: () => number = Math.random,
  cfg: FieldConfig = DEFAULT_CONFIG,
): void {
  if (width <= 0 || height <= 0 || !Number.isFinite(dt)) return
  const step = Math.min(Math.max(dt, 0), 0.05)
  if (step === 0) return

  const decay = Math.exp(-cfg.damping * step)
  const energyDecay = Math.exp(-2.8 * step)
  const r2 = cfg.radius * cfg.radius
  const spanX = width + cfg.margin * 2
  const spanY = height + cfg.margin * 2

  for (const p of particles) {
    if (pointer.active) {
      const dx = p.x - pointer.x
      const dy = p.y - pointer.y
      const distSq = dx * dx + dy * dy
      if (distSq < r2) {
        const dist = Math.sqrt(distSq)
        const falloff = 1 - dist / cfg.radius
        const nx = dist > 0.001 ? dx / dist : 1
        const ny = dist > 0.001 ? dy / dist : 0
        const tx = -ny
        const ty = nx
        p.vx += (nx * cfg.repel + tx * cfg.swirl + pointer.vx * cfg.wake) * falloff * step
        p.vy += (ny * cfg.repel + ty * cfg.swirl + pointer.vy * cfg.wake) * falloff * step
        p.energy = Math.max(p.energy * energyDecay, falloff)
        if (falloff > 0.25 && rand() < cfg.mutateRate * falloff * step) {
          p.glyph = (p.glyph + 1 + Math.floor(rand() * (GLYPHS.length - 1))) % GLYPHS.length
        }
      } else {
        p.energy *= energyDecay
        if (p.energy < 0.005) p.energy = 0
      }
    } else {
      p.energy *= energyDecay
      if (p.energy < 0.005) p.energy = 0
    }

    p.vx *= decay
    p.vy *= decay
    p.x = wrap(p.x + (p.baseVx + p.vx) * step, spanX, cfg.margin)
    p.y = wrap(p.y + (p.baseVy + p.vy) * step, spanY, cfg.margin)
  }
}

export function resizeField(
  particles: Particle[],
  oldWidth: number,
  oldHeight: number,
  newWidth: number,
  newHeight: number,
  rand: () => number = Math.random,
  cfg: FieldConfig = DEFAULT_CONFIG,
): Particle[] {
  const target = particleCount(newWidth, newHeight, cfg)
  if (target === 0) return []
  const sx = oldWidth > 0 ? newWidth / oldWidth : 1
  const sy = oldHeight > 0 ? newHeight / oldHeight : 1
  const next = particles.slice(0, target).map((p) => ({
    ...p,
    x: oldWidth > 0 ? p.x * sx : rand() * newWidth,
    y: oldHeight > 0 ? p.y * sy : rand() * newHeight,
  }))
  while (next.length < target) next.push(makeParticle(newWidth, newHeight, rand, cfg))
  return next
}
```

- [x] Step 2: Write `src/lib/particles.test.ts`:

```ts
import { expect, test } from "vitest"
import { createField, DEFAULT_CONFIG, GLYPHS, particleCount, resizeField, stepField, type Particle, type Pointer } from "./particles"

function mulberry(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sampleParticle(overrides: Partial<Particle> = {}): Particle {
  return {
    x: 200,
    y: 200,
    vx: 0,
    vy: 0,
    baseVx: 10,
    baseVy: -5,
    glyph: 0,
    size: 13,
    baseAlpha: 0.12,
    tone: 1,
    energy: 0,
    ...overrides,
  }
}

test("particleCount scales with area, clamps to bounds, and rejects non-positive sizes", () => {
  expect(particleCount(0, 800)).toBe(0)
  expect(particleCount(1200, -10)).toBe(0)
  expect(particleCount(320, 480)).toBe(DEFAULT_CONFIG.minParticles)
  expect(particleCount(1440, 900)).toBe(72)
  expect(particleCount(3840, 2160)).toBe(DEFAULT_CONFIG.maxParticles)
})

test("createField populates valid in-bounds particles with zero initial energy", () => {
  const field = createField(1200, 800, mulberry(7))
  expect(field.length).toBe(particleCount(1200, 800))
  for (const p of field) {
    expect(p.x).toBeGreaterThanOrEqual(0)
    expect(p.x).toBeLessThanOrEqual(1200)
    expect(p.y).toBeGreaterThanOrEqual(0)
    expect(p.y).toBeLessThanOrEqual(800)
    expect(p.glyph).toBeGreaterThanOrEqual(0)
    expect(p.glyph).toBeLessThan(GLYPHS.length)
    expect(p.energy).toBe(0)
  }
})

test("stepField drifts particles and wraps cleanly across viewport edges", () => {
  const p = sampleParticle({ x: 800 + DEFAULT_CONFIG.margin - 1, y: 100, baseVx: 100, baseVy: 0 })
  const pointer: Pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false }
  stepField([p], pointer, 800, 600, 0.05, mulberry(1))
  expect(p.x).toBeLessThan(0)
  expect(p.x).toBeGreaterThanOrEqual(-DEFAULT_CONFIG.margin)
})

test("stepField energizes, repels, swirls, and mutates glyphs near an active pointer", () => {
  const p = sampleParticle({ x: 250, y: 200, baseVx: 0, baseVy: 0, glyph: 2 })
  const pointer: Pointer = { x: 200, y: 200, vx: 0, vy: 0, active: true }
  stepField([p], pointer, 800, 600, 0.04, () => 0.01)
  expect(p.energy).toBeGreaterThan(0.5)
  expect(p.vx).toBeGreaterThan(0)
  expect(p.vy).toBeGreaterThan(0)
  expect(p.glyph).not.toBe(2)
})

test("stepField handles exact cursor overlap without NaN", () => {
  const p = sampleParticle({ x: 200, y: 200, baseVx: 0, baseVy: 0 })
  const pointer: Pointer = { x: 200, y: 200, vx: 0, vy: 0, active: true }
  stepField([p], pointer, 800, 600, 0.04, mulberry(3))
  expect(Number.isFinite(p.x)).toBe(true)
  expect(Number.isFinite(p.y)).toBe(true)
  expect(p.energy).toBe(1)
})

test("stepField decays energy outside the cursor radius and clamps huge dt spikes", () => {
  const p = sampleParticle({ x: 600, y: 500, baseVx: 10, baseVy: 0, energy: 0.8 })
  const pointer: Pointer = { x: 50, y: 50, vx: 0, vy: 0, active: true }
  stepField([p], pointer, 800, 600, 10, mulberry(5))
  expect(p.energy).toBeLessThan(0.8)
  expect(p.energy).toBeGreaterThan(0.6)
  expect(p.x).toBeCloseTo(600.5, 4)
})

test("resizeField rescales existing coordinates and adjusts particle count", () => {
  const initial = createField(1000, 500, mulberry(11))
  const firstX = initial[0]!.x
  const firstY = initial[0]!.y
  const grown = resizeField(initial, 1000, 500, 2000, 1000, mulberry(12))
  expect(grown.length).toBe(particleCount(2000, 1000))
  expect(grown[0]!.x).toBeCloseTo(firstX * 2, 4)
  expect(grown[0]!.y).toBeCloseTo(firstY * 2, 4)
  const shrunk = resizeField(grown, 2000, 1000, 400, 500, mulberry(13))
  expect(shrunk.length).toBe(particleCount(400, 500))
})
```

- [x] Step 3: Run `npx vitest run src/lib/particles.test.ts` and `npm run build`
- [x] Step 4: Commit `src/lib/particles.ts` and `src/lib/particles.test.ts` with message `feat: add terminal cursor particle simulation and tests`

### Task 2: Add canvas controller, component and landing page wiring → verify: `npm test && npm run build && npm run size` exits 0, `grep -q data-cursor-field dist/index.html` exits 0, and `! grep -q data-cursor-field dist/notes/index.html` exits 0

**Blocked by:** Task 1

**Files:**
- Create: `src/scripts/particles.ts`
- Create: `src/components/CursorField.astro`
- Modify: `src/layouts/Terminal.astro:34-39`
- Modify: `src/styles/base.css:1-12`
- Modify: `src/components/Pager.astro:9-13`
- Modify: `src/pages/index.astro:1-26`

- [ ] Step 1: Write `src/scripts/particles.ts`:

```ts
import { createField, GLYPHS, resizeField, stepField, type Particle, type Pointer } from "../lib/particles"

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function initCursorField(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return () => {}

  const styles = getComputedStyle(document.documentElement)
  const token = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback
  const dim = token("--dim", "#828CB4")
  const accents = [
    token("--cyan", "#38BDF8"),
    token("--blue", "#7AA2F7"),
    token("--green", "#8BD5A8"),
    token("--magenta", "#B49CF5"),
  ]
  const fontFamily = token("--font", "monospace")
  const fonts = [11, 12, 13, 14, 15].map((size) => `${size}px ${fontFamily}`)

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const pointer: Pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false }

  let width = 0
  let height = 0
  let particles: Particle[] = []
  let raf = 0
  let lastFrame = 0
  let lastMove = 0

  const resize = () => {
    const nextW = window.innerWidth
    const nextH = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(nextW * dpr)
    canvas.height = Math.round(nextH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    particles = particles.length === 0 ? createField(nextW, nextH) : resizeField(particles, width, height, nextW, nextH)
    width = nextW
    height = nextH
  }

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    let currentSize = -1
    for (const p of particles) {
      if (p.size !== currentSize) {
        currentSize = p.size
        ctx.font = fonts[p.size - 11] ?? fonts[2]!
      }
      ctx.fillStyle = p.energy > 0.08 ? (accents[p.tone] ?? dim) : dim
      ctx.globalAlpha = Math.min(0.7, p.baseAlpha + p.energy * 0.52)
      ctx.fillText(GLYPHS[p.glyph] ?? ".", p.x, p.y)
    }
    ctx.globalAlpha = 1
  }

  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
    lastFrame = 0
  }

  const tick = (now: number) => {
    raf = 0
    if (document.hidden || reduced.matches) return
    const dt = lastFrame ? (now - lastFrame) / 1000 : 1 / 60
    lastFrame = now
    stepField(particles, pointer, width, height, dt)
    pointer.vx *= 0.85
    pointer.vy *= 0.85
    draw()
    raf = requestAnimationFrame(tick)
  }

  const start = () => {
    if (raf || document.hidden || reduced.matches) return
    lastFrame = 0
    raf = requestAnimationFrame(tick)
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    const now = performance.now()
    if (pointer.active) {
      const dt = Math.max((now - lastMove) / 1000, 0.008)
      pointer.vx = clamp((e.clientX - pointer.x) / dt, -1200, 1200)
      pointer.vy = clamp((e.clientY - pointer.y) / dt, -1200, 1200)
    } else {
      pointer.vx = 0
      pointer.vy = 0
      pointer.active = true
    }
    pointer.x = e.clientX
    pointer.y = e.clientY
    lastMove = now
  }

  const onLeave = () => {
    pointer.active = false
    pointer.vx = 0
    pointer.vy = 0
  }

  const onVisibility = () => {
    if (document.hidden) stop()
    else start()
  }

  const onMotion = () => {
    if (reduced.matches) {
      stop()
      ctx.clearRect(0, 0, width, height)
    } else {
      start()
    }
  }

  resize()
  window.addEventListener("resize", resize, { passive: true })
  window.addEventListener("pointermove", onMove, { passive: true })
  document.addEventListener("pointerleave", onLeave)
  window.addEventListener("blur", onLeave)
  document.addEventListener("visibilitychange", onVisibility)
  reduced.addEventListener("change", onMotion)

  if (!reduced.matches) start()

  return () => {
    stop()
    window.removeEventListener("resize", resize)
    window.removeEventListener("pointermove", onMove)
    document.removeEventListener("pointerleave", onLeave)
    window.removeEventListener("blur", onLeave)
    document.removeEventListener("visibilitychange", onVisibility)
    reduced.removeEventListener("change", onMotion)
  }
}
```

- [ ] Step 2: Write `src/components/CursorField.astro`:

```astro
<canvas class="cursor-field" aria-hidden="true" data-cursor-field></canvas>
<script>
  import { initCursorField } from "../scripts/particles"
  const canvas = document.querySelector<HTMLCanvasElement>("[data-cursor-field]")
  if (canvas) initCursorField(canvas)
</script>
<style>
  .cursor-field {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .cursor-field { display: none; }
  }
</style>
```

- [ ] Step 3: Update `src/layouts/Terminal.astro:34-39` to expose `<slot name="backdrop" />` before `<TmuxBar>`:

```astro
  <body>
    <slot name="backdrop" />
    <TmuxBar active={active} />
    <main><slot /></main>
    <Pager text={pager} right={pagerRight} id={pagerId} />
    <HelpDialog />
```

- [ ] Step 4: Update `src/styles/base.css:1-12` to elevate `main` above the fixed `z-index: 0` backdrop:

```css
main { position: relative; z-index: 1; }
```

- [ ] Step 5: Update `src/components/Pager.astro:9-13` so `.pager` sits above the fixed `z-index: 0` backdrop:

```css
<style>
  .pager { position: relative; z-index: 1; display: flex; justify-content: space-between; background: var(--fg); color: var(--bg); padding: 6px 24px; font-size: 14px; }
  .right { color: var(--sel); }
  @media (max-width: 760px) { .pager { padding: 6px 12px; font-size: 12px; } .right { display: none; } }
</style>
```

- [ ] Step 6: Update `src/pages/index.astro:1-26` to import and mount `<CursorField slot="backdrop" />`:

```astro
---
import Terminal from "../layouts/Terminal.astro"
import CursorField from "../components/CursorField.astro"
import ManPage from "../components/ManPage.astro"
import Ticker from "../components/Ticker.astro"
import SeeAlso from "../components/SeeAlso.astro"
import Picker from "../components/Picker.astro"
import { getRepos } from "../lib/repos"
import NoteRow from "../components/NoteRow.astro"
import { getNotes } from "../lib/notes"
import Shipped from "../components/Shipped.astro"
import { getShipped } from "../lib/shipped"

const repos = await getRepos()
const stars = repos.reduce((n, r) => n + r.stars, 0)
const forks = repos.reduce((n, r) => n + r.forks, 0)
const shipped = await getShipped(repos)
const notes = (await getNotes()).slice(0, 3)
---
<Terminal
  title="Rizki Rakasiwi, senior Android engineer"
  description="Seven years of Kotlin and Compose for banking, insurance and gaming apps. After hours: C, Rust and CUDA."
  active={0}
  pager="Manual page rizki(1) line 1 (press h for help)"
  pagerRight="built with Astro"
>
  <CursorField slot="backdrop" />
  <ManPage />
```

- [ ] Step 7: Run `npm test && npm run build && npm run size` and verify `grep -q data-cursor-field dist/index.html && ! grep -q data-cursor-field dist/notes/index.html`
- [ ] Step 8: Commit all modified and created files in this task with message `feat: mount cursor particle field on landing page`
