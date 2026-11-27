import { FIELD, SCRAMBLE, ageRipples, baseIntensity, glyphFor, hash, lens, ring, type Ripple } from "../lib/field"

// Draws the ASCII field on a fixed canvas. It only animates while something excites it
// (a moving cursor, a ripple), then settles and stops, so an idle page costs nothing.
export function initField(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const css = getComputedStyle(document.documentElement)
  const token = (name: string) => css.getPropertyValue(name).trim()
  const dim = token("--dim")
  const blue = token("--blue")
  const accents = ["--cyan", "--blue", "--green", "--magenta"].map(token)
  const font = `14px ${token("--font")}`
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
  const { cellW, cellH } = FIELD

  let w = 0, h = 0, cols = 0, rows = 0, heroRows = 0
  let energy = new Float32Array(0)
  // Coverage of the initials, in page cells.
  let mask = new Float32Array(0), maskC0 = 0, maskR0 = 0, maskCols = 0, maskRows = 0
  let ripples: Ripple[] = []
  let raf = 0, last = 0, time = 0
  const pointer = { x: 0, y: 0, moved: false }

  const buildMask = () => {
    const mark = document.querySelector<HTMLElement>("[data-field-mark]")
    const box = mark?.getBoundingClientRect()
    maskCols = maskRows = 0
    if (!box || box.width < cellW * 8) return
    const off = document.createElement("canvas")
    off.width = Math.ceil(box.width)
    off.height = Math.ceil(box.height)
    const o = off.getContext("2d", { willReadFrequently: true })
    if (!o) return
    const text = mark!.dataset.fieldMark || "rr"
    let size = off.height
    o.font = `700 ${size}px ${token("--font")}`
    size = Math.min(size, (size * off.width) / o.measureText(text).width) * 0.95
    o.font = `700 ${size}px ${token("--font")}`
    o.textAlign = "center"
    o.textBaseline = "middle"
    o.fillText(text, off.width / 2, off.height / 2)
    const px = o.getImageData(0, 0, off.width, off.height).data
    maskC0 = Math.round((box.left + window.scrollX) / cellW)
    maskR0 = Math.round((box.top + window.scrollY) / cellH)
    maskCols = Math.floor(off.width / cellW)
    maskRows = Math.floor(off.height / cellH)
    mask = new Float32Array(maskCols * maskRows)
    for (let r = 0; r < maskRows; r++) for (let c = 0; c < maskCols; c++) {
      const x = Math.floor(c * cellW + cellW / 2), y = Math.floor(r * cellH + cellH / 2)
      mask[r * maskCols + c] = px[(y * off.width + x) * 4 + 3]! / 255
    }
  }

  const maskAt = (c: number, pr: number) => {
    const mc = c - maskC0, mr = pr - maskR0
    return mc < 0 || mr < 0 || mc >= maskCols || mr >= maskRows ? 0 : mask[mr * maskCols + mc]!
  }

  const resize = () => {
    w = window.innerWidth
    h = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    cols = Math.ceil(w / cellW)
    rows = Math.ceil(h / cellH) + 1
    energy = new Float32Array(cols * rows)
    const hero = document.querySelector<HTMLElement>("[data-field-hero]")
    heroRows = Math.ceil((hero ? hero.offsetTop + hero.offsetHeight : h) / cellH)
    buildMask()
    draw()
  }

  const draw = () => {
    ctx.clearRect(0, 0, w, h)
    ctx.font = font
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const sy = window.scrollY
    const r0 = Math.floor(sy / cellH)
    const sub = sy - r0 * cellH
    const tick = Math.floor(time * 12)
    for (let r = 0; r < rows; r++) {
      const pr = r + r0
      const y = r * cellH - sub + cellH / 2
      for (let c = 0; c < cols; c++) {
        const x = c * cellW + cellW / 2
        let e = energy[r * cols + c]!
        for (const rp of ripples) e = Math.max(e, ring(Math.hypot(x - rp.x, y - rp.y), rp.age))
        const m = maskAt(c, pr)
        const base = baseIntensity(c, pr, heroRows, m)
        const n = hash(c + 7, pr)
        if (e > 0.12) {
          ctx.fillStyle = accents[Math.floor(n * accents.length)]!
          ctx.globalAlpha = Math.min(0.95, 0.3 + e * 0.7)
          ctx.fillText(SCRAMBLE[Math.floor(n * SCRAMBLE.length + tick) % SCRAMBLE.length]!, x, y)
        } else if (base > 0) {
          ctx.fillStyle = m > 0.5 ? blue : dim
          ctx.globalAlpha = m > 0.5 ? 0.6 : 0.32
          ctx.fillText(glyphFor(base), x, y)
        }
      }
    }
    ctx.globalAlpha = 1
  }

  const excite = () => {
    const rad = FIELD.lensRadius
    const c0 = Math.max(0, Math.floor((pointer.x - rad) / cellW)), c1 = Math.min(cols - 1, Math.ceil((pointer.x + rad) / cellW))
    const sub = window.scrollY % cellH
    const r0 = Math.max(0, Math.floor((pointer.y + sub - rad) / cellH)), r1 = Math.min(rows - 1, Math.ceil((pointer.y + sub + rad) / cellH))
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * cols + c
      const k = lens(Math.hypot(c * cellW + cellW / 2 - pointer.x, r * cellH - sub + cellH / 2 - pointer.y))
      if (k > energy[i]!) energy[i] = k
    }
  }

  const frame = (now: number) => {
    raf = 0
    if (document.hidden) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60
    last = now
    time += dt
    const keep = Math.exp(-FIELD.trailDecay * dt)
    let live = false
    for (let i = 0; i < energy.length; i++) {
      const v = energy[i]! * keep
      energy[i] = v < 0.01 ? 0 : v
      if (v >= 0.01) live = true
    }
    if (pointer.moved) { excite(); pointer.moved = false; live = true }
    ripples = ageRipples(ripples, dt)
    draw()
    if (live || ripples.length) raf = requestAnimationFrame(frame)
    else last = 0
  }

  const wake = () => { if (!raf && !reduced.matches) raf = requestAnimationFrame(frame) }
  let scrollQueued = false
  const onScroll = () => {
    if (raf || scrollQueued) return
    scrollQueued = true
    requestAnimationFrame(() => { scrollQueued = false; if (!raf) draw() })
  }

  resize()
  window.addEventListener("resize", resize, { passive: true })
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || reduced.matches) return
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.moved = true
    wake()
  }, { passive: true })
  window.addEventListener("pointerdown", (e) => {
    if (reduced.matches) return
    ripples.push({ x: e.clientX, y: e.clientY, age: 0 })
    wake()
  }, { passive: true })
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { last = 0; wake() } })
  // Webfont arrives after the first paint: redraw the initials in it.
  document.fonts?.ready.then(() => { buildMask(); draw() })
}
