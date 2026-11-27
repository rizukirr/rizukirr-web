// A grid of ASCII glyphs behind the home page. Pure math only: the canvas driver is scripts/field.ts.

// Density ramp, light to heavy. Index 0 is an empty cell.
export const RAMP = " .:-=+*#%@"
// Glyphs a cell flickers through while the cursor or a ripple excites it.
export const SCRAMBLE = "01$>_/*+:#~^[]{}<=;%"

export const FIELD = {
  cellW: 14,
  cellH: 20,
  lensRadius: 150,
  trailDecay: 4.5, // per second, energy left after t seconds is exp(-trailDecay * t)
  rippleSpeed: 700, // px per second
  rippleWidth: 46,
  rippleLife: 1.3, // seconds
} as const

export interface Ripple { x: number; y: number; age: number }

// Deterministic 0..1 hash of a cell, so the texture is the same on every visit.
export function hash(c: number, r: number): number {
  let h = Math.imul(c | 0, 374761393) ^ Math.imul(r | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Glyph for an intensity in 0..1.
export function glyphFor(intensity: number): string {
  const i = Math.max(0, Math.min(1, intensity))
  return RAMP[Math.min(RAMP.length - 1, Math.floor(i * RAMP.length))]!
}

// Resting intensity of a cell. Rows are page rows (scrolled with the page), so the texture is
// denser on the first screen and thins out to a sparse dust under the reading sections.
// mask is the 0..1 coverage of the initials at this cell.
export function baseIntensity(c: number, pageRow: number, heroRows: number, mask: number): number {
  const n = hash(c, pageRow)
  if (mask > 0.5) return 0.45 + n * 0.5
  const depth = heroRows > 0 ? pageRow / heroRows : 1
  const density = depth < 1 ? 0.22 - depth * 0.1 : 0.05
  return n < density ? 0.1 + (n / density) * 0.22 : 0
}

// 0..1 strength of the cursor lens at distance d.
export function lens(d: number, radius: number = FIELD.lensRadius): number {
  if (d >= radius) return 0
  const f = 1 - d / radius
  return f * f
}

// 0..1 strength of a ripple ring at distance d from its centre, age seconds after the click.
export function ring(d: number, age: number): number {
  if (age < 0 || age >= FIELD.rippleLife) return 0
  const edge = age * FIELD.rippleSpeed
  const off = Math.abs(d - edge)
  if (off >= FIELD.rippleWidth) return 0
  return (1 - off / FIELD.rippleWidth) * (1 - age / FIELD.rippleLife)
}

// Advance ripples by dt and drop the finished ones.
export function ageRipples(list: Ripple[], dt: number): Ripple[] {
  return list.map((r) => ({ ...r, age: r.age + dt })).filter((r) => r.age < FIELD.rippleLife)
}
