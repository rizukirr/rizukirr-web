import { panelIndex } from "../lib/strip"

export function initStrip(): void {
  const root = document.querySelector<HTMLElement>("[data-strip]")
  const track = root?.querySelector<HTMLElement>("[data-track]")
  const controls = root?.querySelector<HTMLElement>("[data-controls]")
  if (!root || !track || !controls) return
  const panels = [...track.children] as HTMLElement[]
  const prev = controls.querySelector<HTMLButtonElement>("[data-prev]")!
  const next = controls.querySelector<HTMLButtonElement>("[data-next]")!
  const count = controls.querySelector<HTMLElement>("[data-count]")!
  const width = () => panels[0]?.getBoundingClientRect().width ?? 1

  const update = () => {
    const i = panelIndex(track.scrollLeft, width(), panels.length)
    count.textContent = `${i + 1}/${panels.length}`
    prev.disabled = track.scrollLeft <= 1
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1
  }
  const go = (dir: number) => track.scrollBy({ left: dir * width() })

  controls.hidden = false
  prev.addEventListener("click", () => go(-1))
  next.addEventListener("click", () => go(1))
  track.addEventListener("scroll", update, { passive: true })
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1) }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1) }
  })
  update()
}
