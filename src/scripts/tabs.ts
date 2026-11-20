import { isTyping } from "../lib/keys"
import { digitIndex, nextIndex } from "../lib/tabs"

export function initTabs(): void {
  const root = document.querySelector<HTMLElement>("[data-tabs]")
  const list = root?.querySelector<HTMLElement>("[data-tablist]")
  const foot = root?.querySelector<HTMLElement>("[data-foot]")
  if (!root || !list || !foot) return
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const panels = [...root.querySelectorAll<HTMLElement>("[data-panel]")]
  const pos = foot.querySelector<HTMLElement>("[data-pos]")
  let current = 0

  const show = (i: number, focus = false) => {
    current = i
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1 })
    panels.forEach((p, j) => { p.hidden = j !== i })
    if (pos) pos.textContent = `${i + 1} of ${tabs.length}`
    const t = tabs[i]
    if (t) list.scrollTo({ left: t.offsetLeft - list.clientWidth / 2 + t.clientWidth / 2 })
    if (focus) t?.focus()
  }

  list.hidden = false
  foot.hidden = false
  tabs.forEach((t, i) => t.addEventListener("click", () => show(i)))
  list.addEventListener("keydown", (e) => {
    const k = nextIndex(e.key, current, tabs.length)
    if (k !== null) { e.preventDefault(); show(k, true) }
  })
  foot.querySelector("[data-prev]")?.addEventListener("click", () => show(nextIndex("ArrowLeft", current, tabs.length) ?? 0))
  foot.querySelector("[data-next]")?.addEventListener("click", () => show(nextIndex("ArrowRight", current, tabs.length) ?? 0))
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement)) return
    const d = digitIndex(e.key, tabs.length)
    if (d !== null) { show(d); root.scrollIntoView({ block: "nearest" }) }
  })
  show(0)
}
