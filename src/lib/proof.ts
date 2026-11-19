import type { Fact, GhRelease, GhRuns, ProofRaw, ProofSnapshot, Repo, ShippedItem, ShippedView } from "../data/types"

const fmt = new Intl.NumberFormat("en-US")

export function summarize(releases: GhRelease[], runs: GhRuns): ProofRaw {
  const published = releases.filter((r) => !r.draft)
  const latest = published[0]
  const conclusion = runs.workflow_runs[0]?.conclusion
  return {
    releases: published.length,
    latestTag: latest?.tag_name ?? null,
    latestDate: latest?.published_at?.slice(0, 10) ?? null,
    downloads: published.reduce((n, r) => n + r.assets.reduce((m, a) => m + a.download_count, 0), 0),
    ci: runs.total_count === 0 || conclusion == null ? "none" : conclusion === "success" ? "success" : "failure",
  }
}

export function proofFacts(p: ProofRaw | undefined, stars: number): Fact[] {
  const facts: Fact[] = []
  if (p && p.downloads > 0) facts.push({ num: fmt.format(p.downloads), text: "downloads", tone: "plain" })
  else if (stars > 0) facts.push({ num: fmt.format(stars), text: "stars", tone: "plain" })
  if (p && p.releases >= 1) facts.push({ num: fmt.format(p.releases), text: p.releases === 1 ? "release" : "releases", tone: "plain" })
  if (p?.latestTag) facts.push({ text: `latest ${p.latestTag}${p.latestDate ? `, ${p.latestDate}` : ""}`, tone: "plain" })
  if (p?.ci === "success") facts.push({ text: "tests passing", tone: "ok" })
  if (p?.ci === "failure") facts.push({ text: "tests failing", tone: "bad" })
  return facts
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

export function buildShipped(items: ShippedItem[], proofs: Record<string, ProofRaw>, repos: Pick<Repo, "name" | "stars" | "homepage">[]): ShippedView[] {
  return items.map((it) => {
    if (it.kind === "work") {
      return {
        name: it.name, side: it.side, note: it.note, text: it.text,
        facts: [...it.proof.map((t): Fact => ({ text: t, tone: "key" })), { text: "live on Google Play", tone: "ok" }],
        get: { href: it.store, text: "Get it on Google Play" },
      }
    }
    const p = proofs[it.repo]
    const repo = repos.find((r) => r.name === it.repo.split("/")[1])
    const stars = repo?.stars ?? 0
    const site = repo?.homepage ? { href: repo.homepage, text: repo.homepage.replace(/^https?:\/\//, "").replace(/\/$/, "") } : undefined
    return {
      name: it.name, side: it.side, text: it.text,
      facts: [...proofFacts(p, stars), ...(it.extra ?? []).map((t): Fact => ({ text: t, tone: "plain" }))],
      get: { label: it.getLabel, text: it.get.replace("{tag}", p?.latestTag ?? "latest") },
      ...(site ? { site } : {}),
    }
  })
}
