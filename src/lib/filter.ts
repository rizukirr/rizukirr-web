import type { Category, Repo } from "../data/types"

export type Filter = Category | "all"

export function haystack(r: Pick<Repo, "name" | "description" | "topics">): string {
  return `${r.name} ${r.description} ${r.topics.join(" ")}`.toLowerCase()
}

export function matches(r: Pick<Repo, "name" | "description" | "topics" | "category">, query: string, cat: Filter): boolean {
  if (cat !== "all" && r.category !== cat) return false
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = haystack(r)
  return terms.every((t) => hay.includes(t))
}

export function inCategory<T extends Pick<Repo, "category">>(repos: T[], cat: Filter): number {
  return cat === "all" ? repos.length : repos.filter((r) => r.category === cat).length
}

export function countLabel(shown: number, total: number): string {
  return `${shown}/${total}`
}
