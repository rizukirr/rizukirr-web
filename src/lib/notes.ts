import { getCollection, type CollectionEntry } from "astro:content"
import { groupSeries, seriesId, type Series, type SeriesMeta } from "./series"

export type Note = CollectionEntry<"notes">

export async function getNotes(): Promise<Note[]> {
  const all = await getCollection("notes", (n) => import.meta.env.DEV || !n.data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export async function getSeries(): Promise<Map<string, Series<Note>>> {
  const meta: SeriesMeta = new Map()
  for (const m of await getCollection("seriesMeta")) {
    const id = seriesId(m.id)
    if (id) meta.set(id, m.data)
  }
  return groupSeries(await getNotes(), meta)
}

// Where a note sits in its series, or undefined for a standalone note.
export function partOf(note: Note, all: Map<string, Series<Note>>) {
  const series = all.get(seriesId(note.id) ?? "")
  if (!series) return undefined
  const i = series.parts.findIndex((p) => p.id === note.id)
  return { series, n: i + 1, total: series.parts.length, prev: series.parts[i - 1], next: series.parts[i + 1] }
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}
