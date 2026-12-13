import type { Category, Repo } from "../data/types"

export type Filter = Category | "all" | "published"

// `shipped` is set on repos that are also in the published showcase. The "published" filter keeps only those.
type Filterable = Pick<Repo, "category"> & { shipped?: unknown }

function inFilter(r: Filterable, cat: Filter): boolean {
  return cat === "all" || (cat === "published" ? Boolean(r.shipped) : r.category === cat)
}

export function haystack(r: Pick<Repo, "name" | "description" | "topics">): string {
  return `${r.name} ${r.description} ${r.topics.join(" ")}`.toLowerCase()
}

export function matches(r: Pick<Repo, "name" | "description" | "topics"> & Filterable, query: string, cat: Filter): boolean {
  if (!inFilter(r, cat)) return false
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = haystack(r)
  return terms.every((t) => hay.includes(t))
}

export function inCategory<T extends Filterable>(repos: T[], cat: Filter): number {
  return repos.filter((r) => inFilter(r, cat)).length
}

export function countLabel(shown: number, total: number): string {
  return `${shown}/${total}`
}

export const PAGE_SIZE = 20

// The rows on one page, as [from, to) indexes. An out-of-range page lands on the nearest real one.
export function pageOf(page: number, total: number): { page: number; pages: number; from: number; to: number } {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const at = Math.min(Math.max(1, page), pages)
  const from = (at - 1) * PAGE_SIZE
  return { page: at, pages, from, to: Math.min(from + PAGE_SIZE, total) }
}
