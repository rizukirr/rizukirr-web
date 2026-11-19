export function initNotes(): void {
  const input = document.querySelector<HTMLInputElement>("#notes-q")
  const chips = [...document.querySelectorAll<HTMLButtonElement>("[data-note-cat]")]
  const rows = [...document.querySelectorAll<HTMLLIElement>(".row[data-tag]")]
  const count = document.querySelector<HTMLElement>("[data-note-count]")
  if (!input || !count) return
  let tag = "all"
  const apply = () => {
    const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    let shown = 0
    for (const row of rows) {
      const ok = (tag === "all" || row.dataset.tag === tag) && terms.every((t) => (row.dataset.text ?? "").includes(t))
      row.hidden = !ok
      if (ok) shown++
    }
    const total = tag === "all" ? rows.length : rows.filter((r) => r.dataset.tag === tag).length
    count.textContent = `${shown}/${total}`
  }
  input.addEventListener("input", apply)
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; apply() } })
  for (const c of chips) c.addEventListener("click", () => {
    tag = c.dataset.noteCat ?? "all"
    for (const x of chips) x.setAttribute("aria-pressed", String(x === c))
    apply()
  })
}
