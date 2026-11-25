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

export const DEFAULT_CONFIG = {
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
} as const

export function particleCount(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 0
  const scaled = Math.floor((width * height) / DEFAULT_CONFIG.cellArea)
  return Math.max(DEFAULT_CONFIG.minParticles, Math.min(DEFAULT_CONFIG.maxParticles, scaled))
}

function makeParticle(width: number, height: number, rand: () => number): Particle {
  const angle = rand() * Math.PI * 2
  const speed = DEFAULT_CONFIG.baseSpeed * (0.45 + rand() * 0.9)
  return {
    x: rand() * width,
    y: rand() * height,
    vx: 0,
    vy: 0,
    baseVx: Math.cos(angle) * speed,
    baseVy: Math.sin(angle) * speed,
    glyph: Math.floor(rand() * GLYPHS.length),
    size: 11 + Math.floor(rand() * 5),
    // Resting glyphs at 40%, under the cursor glow (up to 0.7, in color).
    baseAlpha: 0.4,
    tone: Math.floor(rand() * 4),
    energy: 0,
  }
}

export function createField(
  width: number,
  height: number,
  rand: () => number = Math.random,
): Particle[] {
  const count = particleCount(width, height)
  const list: Particle[] = []
  for (let i = 0; i < count; i++) list.push(makeParticle(width, height, rand))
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
): void {
  if (width <= 0 || height <= 0 || !Number.isFinite(dt)) return
  const step = Math.min(Math.max(dt, 0), 0.05)
  if (step === 0) return

  const decay = Math.exp(-DEFAULT_CONFIG.damping * step)
  const energyDecay = Math.exp(-2.8 * step)
  const r2 = DEFAULT_CONFIG.radius * DEFAULT_CONFIG.radius
  const spanX = width + DEFAULT_CONFIG.margin * 2
  const spanY = height + DEFAULT_CONFIG.margin * 2

  for (const p of particles) {
    if (pointer.active) {
      const dx = p.x - pointer.x
      const dy = p.y - pointer.y
      const distSq = dx * dx + dy * dy
      if (distSq < r2) {
        const dist = Math.sqrt(distSq)
        const falloff = 1 - dist / DEFAULT_CONFIG.radius
        const nx = dist > 0.001 ? dx / dist : 1
        const ny = dist > 0.001 ? dy / dist : 0
        const tx = -ny
        const ty = nx
        p.vx += (nx * DEFAULT_CONFIG.repel + tx * DEFAULT_CONFIG.swirl + pointer.vx * DEFAULT_CONFIG.wake) * falloff * step
        p.vy += (ny * DEFAULT_CONFIG.repel + ty * DEFAULT_CONFIG.swirl + pointer.vy * DEFAULT_CONFIG.wake) * falloff * step
        p.energy = Math.max(p.energy * energyDecay, falloff)
        if (falloff > 0.25 && rand() < DEFAULT_CONFIG.mutateRate * falloff * step) {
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
    p.x = wrap(p.x + (p.baseVx + p.vx) * step, spanX, DEFAULT_CONFIG.margin)
    p.y = wrap(p.y + (p.baseVy + p.vy) * step, spanY, DEFAULT_CONFIG.margin)
  }
}

export function resizeField(
  particles: Particle[],
  oldWidth: number,
  oldHeight: number,
  newWidth: number,
  newHeight: number,
  rand: () => number = Math.random,
): Particle[] {
  const target = particleCount(newWidth, newHeight)
  if (target === 0) return []
  const sx = oldWidth > 0 ? newWidth / oldWidth : 1
  const sy = oldHeight > 0 ? newHeight / oldHeight : 1
  const next = particles.slice(0, target).map((p) => ({
    ...p,
    x: oldWidth > 0 ? p.x * sx : rand() * newWidth,
    y: oldHeight > 0 ? p.y * sy : rand() * newHeight,
  }))
  while (next.length < target) next.push(makeParticle(newWidth, newHeight, rand))
  return next
}
