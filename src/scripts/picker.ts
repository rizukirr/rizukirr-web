import type { Repo } from "../data/types"
import { countLabel, inCategory, matches, type Filter } from "../lib/filter"

export function initPicker(): void {
  const root = document.querySelector<HTMLElement>("[data-picker]")
  const dataEl = document.getElementById("repo-data")
  if (!root || !dataEl) return
  const repos = JSON.parse(dataEl.textContent ?? "[]") as Repo[]
  const input = root.querySelector<HTMLInputElement>("#picker-q")!
  const chips = [...root.querySelectorAll<HTMLButtonElement>(".chip")]
  const list = root.querySelector<HTMLUListElement>("[data-list]")!
  const items = [...list.querySelectorAll<HTMLLIElement>("li")]
  const countEl = root.querySelector<HTMLElement>("[data-count]")!
  const emptyEl = root.querySelector<HTMLElement>("[data-empty]")!
  const preview = root.querySelector<HTMLElement>("[data-preview]")!
  let cat: Filter = "all"
  let selected = 0

  const visible = () => items.filter((li) => !li.hidden)

  function show(i: number): void {
    const r = repos[i]
    if (!r) return
    selected = i
    for (const li of items) li.setAttribute("aria-selected", String(Number(li.dataset.i) === i))
    list.setAttribute("aria-activedescendant", `repo-${i}`)
    const set = (k: string, v: string) => { const el = preview.querySelector<HTMLElement>(`[data-p="${k}"]`); if (el) el.textContent = v }
    set("name", r.name)
    set("description", r.description)
    set("stats", `★ ${r.stars}   ⑂ ${r.forks}   ${r.language}   pushed ${r.pushedAt}`)
    set("topics", r.topics.slice(0, 5).join("  "))
    preview.querySelector<HTMLAnchorElement>('[data-p="url"]')?.setAttribute("href", r.url)
  }

  function apply(): void {
    const q = input.value
    for (const li of items) li.hidden = !matches(repos[Number(li.dataset.i)]!, q, cat)
    const shown = visible()
    countEl.textContent = countLabel(shown.length, inCategory(repos, cat))
    list.scrollTop = 0
    emptyEl.hidden = shown.length > 0
    if (shown.length > 0 && shown.every((li) => Number(li.dataset.i) !== selected)) show(Number(shown[0]!.dataset.i))
  }

  function setCat(next: Filter): void {
    cat = next
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.cat === next))
    apply()
  }

  function move(delta: number): void {
    const shown = visible()
    const at = shown.findIndex((li) => Number(li.dataset.i) === selected)
    const next = shown[Math.min(shown.length - 1, Math.max(0, at + delta))]
    if (next) { show(Number(next.dataset.i)); next.scrollIntoView({ block: "nearest" }) }
  }

  input.addEventListener("input", apply)
  for (const c of chips) c.addEventListener("click", () => setCat(c.dataset.cat as Filter))
  for (const li of items) li.addEventListener("click", () => show(Number(li.dataset.i)))

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1) }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1) }
    else if (e.key === "Enter") { const r = repos[selected]; if (r) window.location.href = r.url }
    else if (e.key === "Escape") { input.value = ""; setCat("all"); list.focus() }
    else if (e.key === "Tab" && e.target === input && !e.shiftKey && input.value === "") {
      const i = chips.findIndex((c) => c.dataset.cat === cat)
      const next = chips[(i + 1) % chips.length]
      if (next && i < chips.length - 1) { e.preventDefault(); setCat(next.dataset.cat as Filter) }
    }
  }
  input.addEventListener("keydown", onKey)
  list.addEventListener("keydown", onKey)
}
