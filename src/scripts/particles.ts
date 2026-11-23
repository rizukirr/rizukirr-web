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
