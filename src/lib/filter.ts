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
