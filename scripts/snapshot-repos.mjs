import { readFileSync, writeFileSync } from "node:fs"
import { shipped } from "../src/data/profile.ts"
import { loadCounts } from "../src/lib/counts.ts"

const SOURCES = [
  "https://api.github.com/users/rizukirr/repos?per_page=100&type=owner",
  "https://api.github.com/orgs/muslimtify-org/repos?per_page=100&type=public",
]
const KEEP = ["name", "description", "stargazers_count", "forks_count", "language", "topics", "pushed_at", "fork", "archived", "html_url", "homepage"]
const headers = { Accept: "application/vnd.github+json" }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const all = []
for (const url of SOURCES) {
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}`)
  for (const r of await res.json()) all.push(Object.fromEntries(KEEP.map((k) => [k, r[k]])))
}
writeFileSync("src/data/repos.json", JSON.stringify(all, null, 2) + "\n")
console.log(`wrote ${all.length} repos to src/data/repos.json`)

const proof = {}
for (const { repo } of shipped.filter((s) => s.kind === "oss")) {
  const get = async (path) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const releases = (await get("releases?per_page=100")).map((r) => ({
    tag_name: r.tag_name, published_at: r.published_at, draft: r.draft,
  }))
  const runs = await get("actions/runs?branch=main&status=completed&per_page=1")
  proof[repo] = { releases, runs: { total_count: runs.total_count, workflow_runs: runs.workflow_runs.map((w) => ({ conclusion: w.conclusion })) } }
}
writeFileSync("src/data/proof.json", JSON.stringify(proof, null, 2) + "\n")
console.log(`wrote proof for ${Object.keys(proof).length} repos to src/data/proof.json`)

const saved = JSON.parse(readFileSync("src/data/downloads.json", "utf8"))
const counts = await loadCounts(shipped, saved, { token: process.env.GITHUB_TOKEN, history: "src/data/history.csv" })
writeFileSync("src/data/downloads.json", JSON.stringify(counts, null, 2) + "\n")
console.log(`wrote ${Object.keys(counts).length} download counts to src/data/downloads.json`)
