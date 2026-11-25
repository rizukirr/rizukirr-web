// A note in a folder belongs to a series: notes/<series>/<part>.md has id "<series>/<part>".
type Entry = { id: string; data: { date: Date; series?: string; part?: number } }

export type Series<T extends Entry> = { id: string; title: string; description: string; parts: T[] }

// From notes/<series>/init.md, keyed by series id.
export type SeriesMeta = Map<string, { name: string; description: string }>

export function seriesId(id: string): string | undefined {
  const i = id.lastIndexOf("/")
  return i === -1 ? undefined : id.slice(0, i)
}

// "terminal-ui-in-c" becomes "Terminal ui in c". Set `series:` on a part for proper casing.
export function humanize(slug: string): string {
  const s = slug.split("/").pop()!.replace(/[-_]+/g, " ").trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Parts run by `part:` when both have one, otherwise oldest first, then by file name.
// The title is init.md's name, else the first `series:` found in that order, else the folder name.
export function groupSeries<T extends Entry>(notes: T[], meta: SeriesMeta = new Map()): Map<string, Series<T>> {
  const out = new Map<string, Series<T>>()
  for (const n of notes) {
    const id = seriesId(n.id)
    if (!id) continue
    if (!out.has(id)) out.set(id, { id, title: "", description: "", parts: [] })
    out.get(id)!.parts.push(n)
  }
  for (const s of out.values()) {
    s.parts.sort(byPart)
    const m = meta.get(s.id)
    s.title = m?.name || (s.parts.find((p) => p.data.series?.trim())?.data.series!.trim() ?? humanize(s.id))
    s.description = m?.description ?? ""
  }
  return out
}

function byPart(a: Entry, b: Entry): number {
  if (a.data.part !== undefined && b.data.part !== undefined && a.data.part !== b.data.part) return a.data.part - b.data.part
  return a.data.date.getTime() - b.data.date.getTime() || a.id.localeCompare(b.id)
}

export type SeriesInfo = { from: Date; to: Date; tags: string[]; description: string }

// What the series index shows for one series: its date range, every tag its parts use (most used
// first), and its description: init.md's, else the first part's summary.
export function seriesInfo<T extends Entry & { data: { tag: string[]; summary: string } }>(s: Series<T>): SeriesInfo {
  const times = s.parts.map((p) => p.data.date.getTime())
  const counts = new Map<string, number>()
  for (const p of s.parts) for (const t of p.data.tag) counts.set(t, (counts.get(t) ?? 0) + 1)
  const tags = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t)
  return {
    from: new Date(Math.min(...times)),
    to: new Date(Math.max(...times)),
    tags,
    description: s.description || (s.parts.find((p) => p.data.summary.trim())?.data.summary ?? ""),
  }
}
