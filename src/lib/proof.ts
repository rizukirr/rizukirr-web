import type { GhRelease, GhRuns, Lane, ProofRaw, ProofSnapshot, Releases, Repo, ShippedItem } from "../data/types"

const YEAR = 365 * 24 * 60 * 60 * 1000

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    dates: releases.flatMap((r) => (!r.draft && r.published_at ? [r.published_at.slice(0, 10)] : [])),
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function laneTicks(dates: string[], now: Date): number[] {
  const start = now.getTime() - YEAR
  return dates.map((d) => (Date.parse(d) - start) / YEAR).filter((f) => f >= 0 && f <= 1).sort((a, b) => a - b)
}

export function axisLabels(now: Date): string[] {
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
  return [12, 9, 6, 3, 0].map((m) => fmt.format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1))))
}

export function shortUrl(href: string): string {
  const url = new URL(href)
  return url.pathname.split("/").filter(Boolean).at(-1) ?? url.hostname
}

async function fetchSnapshot(repo: string, fetchImpl: typeof fetch, token?: string): Promise<{ releases: GhRelease[]; runs: GhRuns }> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers.Authorization = `Bearer ${token}`
  const get = async (path: string) => {
    const res = await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const [releases, runs] = await Promise.all([get("releases?per_page=100"), get("actions/runs?branch=main&status=completed&per_page=1")])
  return { releases: releases as GhRelease[], runs: runs as GhRuns }
}

export async function loadProof(repos: string[], fallback: ProofSnapshot, fetchImpl: typeof fetch = fetch, token?: string): Promise<Record<string, ProofRaw>> {
  let snap: ProofSnapshot
  try {
    const entries = await Promise.all(repos.map(async (r) => [r, await fetchSnapshot(r, fetchImpl, token)] as const))
    snap = Object.fromEntries(entries)
  } catch (err) {
    console.warn(`[github] using proof.json fallback: ${(err as Error).message}`)
    snap = fallback
  }
  return Object.fromEntries(Object.entries(snap).map(([r, s]) => [r, summarize(s.releases, s.runs)]))
}

export function assertShippedKnown(repoPaths: string[], listedNames: string[]): void {
  const names = new Set(listedNames)
  const unknown = repoPaths.filter((p) => !names.has(p.split("/")[1] ?? ""))
  if (unknown.length > 0) throw new Error(`shipped lists repos not in the repo list: ${unknown.join(", ")}`)
}

export function buildReleases(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage">[], now: Date): Releases {
  const lanes: Lane[] = items.flatMap((it) => {
    if (it.kind !== "oss") return []
    const p = proofs[it.repo]
    const repo = repos.find((r) => r.name === it.repo.split("/")[1])
    const lane: Lane = { name: it.name, side: it.side, url: repo?.url ?? `https://github.com/${it.repo}`, ticks: laneTicks(p?.dates ?? [], now), ci: p?.ci ?? "none" }
    if (repo?.homepage) lane.site = { href: repo.homepage, text: shortUrl(repo.homepage) }
    return [lane]
  })
  const work = items.flatMap((it) => (it.kind === "work" ? [{ name: it.name, proof: it.proof.at(-1) ?? "", store: it.store }] : []))
  return { total: lanes.reduce((n, l) => n + l.ticks.length, 0), axis: axisLabels(now), lanes, work }
}
