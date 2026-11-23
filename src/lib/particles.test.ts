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
