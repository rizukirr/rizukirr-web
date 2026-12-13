import type { Category } from "../data/types"
import { isTyping } from "../lib/keys"
import { countLabel, inCategory, matches, pageOf, type Filter } from "../lib/filter"
import { digitIndex } from "../lib/tabs"

type Item = { name: string; description: string; topics: string[]; category: Category; shipped: boolean }

// Search and the filter chips pick the rows, the pager shows 20 of them at a time. Published rows open in place.
export function initProjects(): void {
  const root = document.querySelector<HTMLElement>("[data-projects]")
  const dataEl = document.getElementById("repo-data")
  if (!root || !dataEl) return
  const items = JSON.parse(dataEl.textContent ?? "[]") as Item[]
  const input = root.querySelector<HTMLInputElement>("#picker-q")!
  const chips = [...root.querySelectorAll<HTMLButtonElement>(".chip")]
  const sorts = [...root.querySelectorAll<HTMLButtonElement>("[data-sort]")]
  const list = root.querySelector<HTMLUListElement>("[data-list]")!
  const rows = [...list.querySelectorAll<HTMLLIElement>("li[data-i]")]
  const countEl = root.querySelector<HTMLElement>("[data-count]")!
  const emptyEl = root.querySelector<HTMLElement>("[data-empty]")!
  const first = (chips[0]?.dataset.cat ?? "all") as Filter
  const pager = root.querySelector<HTMLElement>("[data-pager]")!
  const prev = pager.querySelector<HTMLButtonElement>("[data-prev]")!
  const next = pager.querySelector<HTMLButtonElement>("[data-next]")!
  const pageEl = pager.querySelector<HTMLElement>("[data-page]")!
  let cat: Filter = first
  let ordered = rows
  let page = 1

  function apply(to = 1): void {
    const q = input.value
    const found = ordered.filter((li) => matches(items[Number(li.dataset.i)]!, q, cat))
    const at = pageOf(to, found.length)
    page = at.page
    const shown = new Set(found.slice(at.from, at.to))
    for (const li of rows) li.hidden = !shown.has(li)
    emptyEl.hidden = found.length > 0
    countEl.textContent = countLabel(found.length, inCategory(items, cat))
    pageEl.textContent = `page ${at.page} of ${at.pages}`
    // aria-disabled, not disabled, so a button keeps the focus when it reaches the last page.
    prev.setAttribute("aria-disabled", String(at.page === 1))
    next.setAttribute("aria-disabled", String(at.page === at.pages))
  }

  function turn(btn: HTMLButtonElement, by: number): void {
    if (btn.getAttribute("aria-disabled") === "true") return
    for (const d of list.querySelectorAll("details[open]")) d.removeAttribute("open")
    apply(page + by)
    if (root!.getBoundingClientRect().top < 0) root!.scrollIntoView({ block: "start" })
  }

  function setCat(to: Filter): void {
    cat = to
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.cat === to))
    apply()
  }

  // Sort by a number column, biggest first; pressing it again restores the published-first order.
  function sortBy(key: string | null): void {
    for (const b of sorts) b.setAttribute("aria-pressed", String(b.dataset.sort === key))
    const val = (li: HTMLLIElement) => Number(key === "stars" ? li.dataset.stars : li.dataset.dl)
    ordered = key ? [...rows].sort((a, b) => val(b) - val(a) || Number(a.dataset.i) - Number(b.dataset.i)) : rows
    list.append(...ordered)
    apply()
  }

  input.addEventListener("input", () => apply())
  prev.addEventListener("click", () => turn(prev, -1))
  next.addEventListener("click", () => turn(next, 1))
  for (const c of chips) c.addEventListener("click", () => setCat(c.dataset.cat as Filter))
  for (const b of sorts) b.addEventListener("click", () => sortBy(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.sort ?? null))
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { input.value = ""; setCat(first) }
    else if (e.key === "Tab" && !e.shiftKey && input.value === "") {
      const i = chips.findIndex((c) => c.dataset.cat === cat)
      const chip = chips[i + 1]
      if (chip) { e.preventDefault(); setCat(chip.dataset.cat as Filter) }
    }
  })

  // Copy an install command.
  root.addEventListener("click", async (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLButtonElement>("[data-copy]")
    if (!btn) return
    try {
      await navigator.clipboard.writeText(btn.dataset.copy ?? "")
      btn.textContent = "copied"
      btn.dataset.done = ""
    } catch {
      btn.textContent = "select it"
    }
    setTimeout(() => { btn.textContent = "copy"; delete btn.dataset.done }, 1600)
  })

  // 1 to 9 open the nth visible published row.
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || isTyping(document.activeElement)) return
    const open = [...list.querySelectorAll<HTMLLIElement>("li.pub:not([hidden])")]
    const d = digitIndex(e.key, open.length)
    if (d === null) return
    const details = open[d]!.querySelector("details")!
    details.open = !details.open
    details.querySelector("summary")?.focus({ preventScroll: true })
    open[d]!.scrollIntoView({ block: "nearest" })
  })

  pager.hidden = false
  list.classList.add("paged")
  setCat(first)
}
