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
      const ok = (tag === "all" || hasTag(row, tag)) && terms.every((t) => (row.dataset.text ?? "").includes(t))
      row.hidden = !ok
      if (ok) shown++
    }
    const total = tag === "all" ? rows.length : rows.filter((r) => hasTag(r, tag)).length
    count.textContent = `${shown}/${total}`
    // A year with nothing left to show hides its heading too.
    for (const y of document.querySelectorAll<HTMLElement>("[data-year]")) y.hidden = !y.querySelector(".row:not([hidden])")
  }
  // Select a tag and mirror it in the address (?tag=), so a filtered list can be shared or reloaded.
  const select = (next: string) => {
    tag = chips.some((c) => c.dataset.noteCat === next) ? next : "all"
    for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.noteCat === tag))
    // The chip row scrolls sideways; bring the selected tag into view.
    const chip = chips.find((c) => c.dataset.noteCat === tag)
    if (chip) chip.parentElement!.scrollLeft = chip.offsetLeft - chip.parentElement!.offsetLeft - 8
    const url = new URL(window.location.href)
    if (tag === "all") url.searchParams.delete("tag")
    else url.searchParams.set("tag", tag)
    history.replaceState(null, "", url)
    apply()
  }

  input.addEventListener("input", apply)
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; apply() } })
  for (const c of chips) c.addEventListener("click", () => select(c.dataset.noteCat ?? "all"))
  // A tag clicked on this page filters in place instead of reloading it.
  document.addEventListener("click", (e) => {
    const link = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[data-tag-link]")
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    select(link.dataset.tagLink ?? "all")
    window.scrollTo({ top: 0 })
  })
  select(new URLSearchParams(window.location.search).get("tag") ?? "all")
}

function hasTag(row: HTMLElement, tag: string): boolean {
  return (row.dataset.tag ?? "").split(" ").includes(tag)
}
