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
