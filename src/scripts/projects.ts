import type { Category } from "../data/types"
import { isTyping } from "../lib/keys"
import { countLabel, inCategory, matches, type Filter } from "../lib/filter"
import { digitIndex } from "../lib/tabs"

type Item = { name: string; description: string; topics: string[]; category: Category; shipped: boolean }

// Search and the filter chips hide the rows that do not match. Published rows open in place.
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
  let cat: Filter = first

  function apply(): void {
    const q = input.value
    let shown = 0
    for (const li of rows) {
      const ok = matches(items[Number(li.dataset.i)]!, q, cat)
      li.hidden = !ok
      if (ok) shown++
    }
    list.hidden = shown === 0
    emptyEl.hidden = shown > 0
    countEl.textContent = countLabel(shown, inCategory(items, cat))
  }

  function setCat(next: Filter): void {
    cat = next
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.cat === next))
    apply()
  }

  // Sort by a number column, biggest first; pressing it again restores the published-first order.
  function sortBy(key: string | null): void {
    for (const b of sorts) b.setAttribute("aria-pressed", String(b.dataset.sort === key))
    const val = (li: HTMLLIElement) => Number(key === "stars" ? li.dataset.stars : li.dataset.dl)
    const order = key ? [...rows].sort((a, b) => val(b) - val(a) || Number(a.dataset.i) - Number(b.dataset.i)) : rows
    list.append(...order)
  }

  input.addEventListener("input", apply)
  for (const c of chips) c.addEventListener("click", () => setCat(c.dataset.cat as Filter))
  for (const b of sorts) b.addEventListener("click", () => sortBy(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.sort ?? null))
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { input.value = ""; setCat(first) }
    else if (e.key === "Tab" && !e.shiftKey && input.value === "") {
      const i = chips.findIndex((c) => c.dataset.cat === cat)
      const next = chips[i + 1]
      if (next) { e.preventDefault(); setCat(next.dataset.cat as Filter) }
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

  setCat(first)
}
