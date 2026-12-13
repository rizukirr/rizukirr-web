import type { GhRelease, GhRuns, ProofRaw, ProofSnapshot, Repo, Shipped, ShippedItem, Stat, Tab } from "../data/types"

const YEAR = 365 * 24 * 60 * 60 * 1000
const fmt = new Intl.NumberFormat("en-US")

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const published = releases.filter((r) => !r.draft)
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    dates: published.flatMap((r) => (r.published_at ? [r.published_at.slice(0, 10)] : [])),
    downloads: published.reduce((n, r) => n + r.assets.reduce((m, a) => m + a.download_count, 0), 0),
    latestTag: published[0]?.tag_name ?? null,
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function laneTicks(dates: string[], now: Date): number[] {
  const start = now.getTime() - YEAR
  return dates.map((d) => (Date.parse(d) - start) / YEAR).filter((f) => f >= 0 && f <= 1).sort((a, b) => a - b)
}

export function axisLabels(now: Date): string[] {
  const label = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
  return [12, 6, 0].map((m) => label.format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - m, 1))))
}

export function stripScheme(href: string): string {
  return href.replace(/^https?:\/\//, "").replace(/\/$/, "")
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

export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "url" | "homepage" | "stars" | "forks">[], now: Date, npmDownloads: Record<string, number> = {}, jitpackMonth: Record<string, number> = {}, crateDownloads: Record<string, number> = {}, pubMonth: Record<string, number> = {}, pypiDownloads: Record<string, number> = {}): Shipped {
  const totals = { downloads: 0, stars: 0, forks: 0, releases: 0 }
  const tabs: Tab[] = items.map((it): Tab => {
    if (it.kind === "work") {
      return {
        key: it.tab, name: it.name, side: it.side, note: it.note, text: it.text, headline: it.headline,
        stats: it.details.map(([label, value]): Stat => (label === "status" ? { label, value, tone: "ok" } : { label, value })),
        links: [], store: it.store,
      }
    }
    const p = proofs[it.repo]
    const repo = repos.find((r) => r.name === it.repo.split("/")[1])
    const stars = repo?.stars ?? 0
    const forks = repo?.forks ?? 0
    const downloads = p?.downloads ?? 0
    const releases = p?.dates.length ?? 0
    const npmCount = it.npm ? npmDownloads[it.npm] ?? 0 : 0
    const registry = npmCount + [it.crate ?? []].flat().reduce((n, c) => n + (crateDownloads[c] ?? 0), 0) + (it.pypi ? pypiDownloads[it.pypi] ?? 0 : 0)
    // monthly counts, so they stay out of the all-time downloads total
    const monthCount = (it.jitpack ? jitpackMonth[it.jitpack] ?? 0 : 0) + (it.pub ? pubMonth[it.pub] ?? 0 : 0)
    totals.downloads += downloads + registry
    totals.stars += stars
    totals.forks += forks
    totals.releases += releases
    const stats: Stat[] = [{ label: "stars", value: `★ ${fmt.format(stars)}` }, { label: "forks", value: `⑂ ${fmt.format(forks)}` }]
    if (releases > 0) stats.push({ label: "releases", value: fmt.format(releases) })
    if (p?.latestTag) stats.push({ label: "latest", value: p.dates[0] ? `${p.latestTag}, ${p.dates[0]}` : p.latestTag })
    if (p?.ci === "success") stats.push({ label: "tests", value: "passing", tone: "ok" })
    if (p?.ci === "failure") stats.push({ label: "tests", value: "failing", tone: "bad" })
    const url = repo?.url ?? `https://github.com/${it.repo}`
    const links = repo?.homepage ? [{ label: "site", href: repo.homepage, text: stripScheme(repo.homepage) }] : []
    links.push({ label: "repo", href: url, text: stripScheme(url) })
    return {
      key: it.tab, name: it.name, side: it.side, text: it.text,
      headline: downloads + registry > 0 ? { value: fmt.format(downloads + registry), label: "downloads" }
        : monthCount > 0 ? { value: fmt.format(monthCount), label: "downloads last month" }
        : { value: fmt.format(stars), label: "stars" },
      stats, ticks: laneTicks(p?.dates ?? [], now), links,
      get: { label: it.getLabel, text: it.get.replace("{tag}", p?.latestTag ?? "latest").replace("{version}", p?.latestTag?.replace(/^v/, "") ?? "latest") },
    }
  })
  return { tabs, totals, axis: axisLabels(now) }
}
