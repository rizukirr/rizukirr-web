// A note in a folder belongs to a series: notes/<series>/<part>.md has id "<series>/<part>".
type Entry = { id: string; data: { date: Date; series?: string; part?: number } }

export type Series<T extends Entry> = { id: string; title: string; parts: T[] }

export function seriesId(id: string): string | undefined {
  const i = id.lastIndexOf("/")
  return i === -1 ? undefined : id.slice(0, i)
}

// "terminal-ui-in-c" becomes "Terminal ui in c". Set `series:` on a part for proper casing.
export function humanize(slug: string): string {
  const s = slug.split("/").pop()!.replace(/[-_]+/g, " ").trim()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Parts run by `part:` when both have one, otherwise oldest first, then by file name. The title is the first `series:` found in that order.
export function groupSeries<T extends Entry>(notes: T[]): Map<string, Series<T>> {
  const out = new Map<string, Series<T>>()
  for (const n of notes) {
    const id = seriesId(n.id)
    if (!id) continue
    if (!out.has(id)) out.set(id, { id, title: "", parts: [] })
    out.get(id)!.parts.push(n)
  }
  for (const s of out.values()) {
    s.parts.sort(byPart)
    s.title = s.parts.find((p) => p.data.series?.trim())?.data.series!.trim() ?? humanize(s.id)
  }
  return out
}

function byPart(a: Entry, b: Entry): number {
  if (a.data.part !== undefined && b.data.part !== undefined && a.data.part !== b.data.part) return a.data.part - b.data.part
  return a.data.date.getTime() - b.data.date.getTime() || a.id.localeCompare(b.id)
}
