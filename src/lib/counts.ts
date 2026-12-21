import { downloads, type DownloadCount, type Options, type Source } from "dlcount"
import { save } from "dlcount/history"
import type { ShippedItem } from "../data/types"

// Download counts keyed by source and package, such as "npm:no-vibe".
export type Counts = Record<string, Pick<DownloadCount, "count" | "period">>

// Everywhere a project is counted. Its repo always is, for GitHub release downloads.
export function countedOn(it: ShippedItem): { source: Source; name: string; key: string }[] {
  if (it.kind !== "oss") return []
  const names: Partial<Record<Source, string | string[]>> = {
    github: it.repo, npm: it.npm, crates: it.crate, jitpack: it.jitpack, pub: it.pub, pypi: it.pypi, flathub: it.flathub,
  }
  return Object.entries(names).flatMap(([source, name]) =>
    [name ?? []].flat().map((n) => ({ source: source as Source, name: n, key: `${source}:${n}` })))
}

// A package that cannot be counted now keeps its saved count, or is left out when it has none.
// With history, each fresh count is also added to that CSV file. A kept count is not, because it is not new.
export async function loadCounts(items: ShippedItem[], saved: Counts, { history, ...options }: Pick<Options, "token" | "fetch"> & { history?: string } = {}): Promise<Counts> {
  const entries = await Promise.all(items.flatMap(countedOn).map(async ({ source, name, key }) => {
    let result: DownloadCount
    try {
      result = await downloads(name, { ...options, source })
    } catch (err) {
      console.warn(`[counts] ${key}: ${saved[key] ? "using the saved count" : "no count"}, ${(err as Error).message}`)
      return saved[key] ? [[key, saved[key]] as const] : []
    }
    if (history) await save(result, history)
    return [[key, { count: result.count, period: result.period }] as const]
  }))
  return Object.fromEntries(entries.flat())
}
