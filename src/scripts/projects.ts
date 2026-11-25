import type { Category } from "../data/types"
import { countLabel, inCategory, matches, type Filter } from "../lib/filter"

type Item = { name: string; description: string; topics: string[]; category: Category; shipped: boolean }

// Search and the filter chips hide the rows that do not match.
export function initProjects(): void {
  const root = document.querySelector<HTMLElement>("[data-projects]")
  const dataEl = document.getElementById("repo-data")
  if (!root || !dataEl) return
  const items = JSON.parse(dataEl.textContent ?? "[]") as Item[]
  const input = root.querySelector<HTMLInputElement>("#picker-q")!
  const chips = [...root.querySelectorAll<HTMLButtonElement>(".chip")]
  const list = root.querySelector<HTMLUListElement>("[data-list]")!
  const rows = [...list.querySelectorAll<HTMLLIElement>("li[data-i]")]
  const countEl = root.querySelector<HTMLElement>("[data-count]")!
  const emptyEl = root.querySelector<HTMLElement>("[data-empty]")!
  let cat: Filter = "all"

  function apply(): void {
    const q = input.value
    let shown = 0
    for (const li of rows) {
      const ok = matches(items[Number(li.dataset.i)]!, q, cat)
      li.hidden = !ok
      if (ok) shown++
    }
    list.hidden = shown === 0
    list.scrollTop = 0
    emptyEl.hidden = shown > 0
    countEl.textContent = countLabel(shown, inCategory(items, cat))
  }

  function setCat(next: Filter): void {
    cat = next
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.cat === next))
    const chip = chips.find((c) => c.dataset.cat === next)
    chip?.scrollIntoView({ block: "nearest", inline: "nearest" })
    apply()
  }

  input.addEventListener("input", apply)
  for (const c of chips) c.addEventListener("click", () => setCat(c.dataset.cat as Filter))
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { input.value = ""; setCat("all") }
    else if (e.key === "Tab" && !e.shiftKey && input.value === "") {
      const i = chips.findIndex((c) => c.dataset.cat === cat)
      const next = chips[i + 1]
      if (next) { e.preventDefault(); setCat(next.dataset.cat as Filter) }
    }
  })
}
