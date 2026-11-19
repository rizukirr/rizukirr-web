import { writeFileSync } from "node:fs"

const SOURCES = [
  "https://api.github.com/users/rizukirr/repos?per_page=100&type=owner",
  "https://api.github.com/orgs/muslimtify-org/repos?per_page=100&type=public",
]
const KEEP = ["name", "description", "stargazers_count", "forks_count", "language", "topics", "pushed_at", "fork", "archived", "html_url"]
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
