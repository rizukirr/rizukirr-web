import type { Category, RawRepo, Repo } from "../data/types"

export const SOURCES = [
  "https://api.github.com/users/rizukirr/repos?per_page=100&type=owner",
  "https://api.github.com/orgs/muslimtify-org/repos?per_page=100&type=public",
]
const EXCLUDED_NAMES = new Set(["rizukirr", ".github", "web"])

export function isListed(r: RawRepo): boolean {
  return !r.fork && !r.name.endsWith("-web") && !EXCLUDED_NAMES.has(r.name)
}

export function normalize(raw: RawRepo[], cats: Record<string, Category>): Repo[] {
  return raw
    .filter(isListed)
    .map((r) => ({
      name: r.name,
      description: r.description ?? "",
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language ?? "",
      topics: r.topics ?? [],
      pushedAt: r.pushed_at.slice(0, 10),
      url: r.html_url,
      homepage: r.homepage ?? "",
      category: cats[r.name] ?? "other",
    }))
    .sort((a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt))
}

export function assertCategoriesKnown(raw: RawRepo[], cats: Record<string, Category>): void {
  const names = new Set(raw.map((r) => r.name))
  const unknown = Object.keys(cats).filter((n) => !names.has(n))
  if (unknown.length > 0) throw new Error(`categories.ts names repos not on GitHub: ${unknown.join(", ")}`)
}

export async function fetchRaw(fetchImpl: typeof fetch = fetch, token?: string): Promise<RawRepo[]> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const pages = await Promise.all(
    SOURCES.map(async (url) => {
      const res = await fetchImpl(url, { headers })
      if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`)
      return (await res.json()) as RawRepo[]
    }),
  )
  return pages.flat()
}

export async function loadRaw(fallback: RawRepo[], fetchImpl: typeof fetch = fetch, token?: string): Promise<RawRepo[]> {
  try {
    return await fetchRaw(fetchImpl, token)
  } catch (err) {
    console.warn(`[github] using repos.json fallback: ${(err as Error).message}`)
    return fallback
  }
}
