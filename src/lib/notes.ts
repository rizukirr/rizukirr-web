import { getCollection, type CollectionEntry } from "astro:content"

export type Note = CollectionEntry<"notes">

export async function getNotes(): Promise<Note[]> {
  const all = await getCollection("notes", (n) => import.meta.env.DEV || !n.data.draft)
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}
