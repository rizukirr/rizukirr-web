import { writeFileSync } from "node:fs"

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

// vibekit: repo paths repeat the oss entries of `shipped` in src/data/profile.ts, keep both in sync
const SHIPPED = ["rizukirr/audx-android", "rizukirr/droid-nvim", "muslimtify-org/muslimtify", "rizukirr/apic", "rizukirr/ccompose", "rizukirr/ht", "rizukirr/libterm", "rizukirr/no-vibe", "rizukirr/vibekit", "rizukirr/hyprsimple", "muslimtify-org/libmuslim", "muslimtify-org/libmuslim-rs", "muslimtify-org/libmuslim-dart", "muslimtify-org/libmuslim-kt", "rizukirr/mmcli", "rizukirr/Freyja"]
const proof = {}
for (const repo of SHIPPED) {
  const get = async (path) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { headers })
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${repo}/${path}`)
    return res.json()
  }
  const releases = (await get("releases?per_page=100")).map((r) => ({
    tag_name: r.tag_name, published_at: r.published_at, draft: r.draft,
    assets: r.assets.map((a) => ({ download_count: a.download_count })),
  }))
  const runs = await get("actions/runs?branch=main&status=completed&per_page=1")
  proof[repo] = { releases, runs: { total_count: runs.total_count, workflow_runs: runs.workflow_runs.map((w) => ({ conclusion: w.conclusion })) } }
}
writeFileSync("src/data/proof.json", JSON.stringify(proof, null, 2) + "\n")
console.log(`wrote proof for ${Object.keys(proof).length} repos to src/data/proof.json`)

// vibekit: package names repeat the npm fields of `shipped` in src/data/profile.ts, keep both in sync
const NPM = ["no-vibe", "@rizukirr/vibekit"]
const now = new Date()
const range = `${new Date(now.getTime() - 530 * 86_400_000).toISOString().slice(0, 10)}:${now.toISOString().slice(0, 10)}`
const npm = {}
for (const p of NPM) {
  const res = await fetch(`https://api.npmjs.org/downloads/point/${range}/${p}`)
  if (!res.ok) throw new Error(`npm ${res.status} for ${p}`)
  const body = await res.json()
  if (typeof body.downloads !== "number") throw new Error(`npm returned no count for ${p}`)
  npm[p] = body.downloads
}
writeFileSync("src/data/npm.json", JSON.stringify(npm, null, 2) + "\n")
console.log(`wrote npm counts for ${Object.keys(npm).length} packages to src/data/npm.json`)

// vibekit: repo paths repeat the jitpack fields of `shipped` in src/data/profile.ts, keep both in sync
const JITPACK = ["com.github.rizukirr/audx-android"]
const jitpack = {}
for (const r of JITPACK) {
  const res = await fetch(`https://jitpack.io/api/downloads/${r}`)
  if (!res.ok) throw new Error(`jitpack ${res.status} for ${r}`)
  const body = await res.json()
  if (typeof body.month !== "number") throw new Error(`jitpack returned no count for ${r}`)
  jitpack[r] = body.month
}
writeFileSync("src/data/jitpack.json", JSON.stringify(jitpack, null, 2) + "\n")
console.log(`wrote JitPack counts for ${Object.keys(jitpack).length} repos to src/data/jitpack.json`)

// vibekit: package names repeat the crate, pub and pypi fields of `shipped` in src/data/profile.ts, keep both in sync
const REGISTRIES = [
  ["crates", ["libmuslim-rs", "freyja", "freyja-sqlx", "freyja-mcp"], (c) => `https://crates.io/api/v1/crates/${c}`, (b) => b.crate?.downloads],
  ["pub", ["libmuslim"], (p) => `https://pub.dev/api/packages/${p}/score`, (b) => b.downloadCount30Days],
  ["pypi", ["mmcli-dl"], (p) => `https://pypistats.org/api/packages/${p}/overall?mirrors=false`, (b) => Array.isArray(b.data) ? b.data.reduce((n, r) => n + r.downloads, 0) : undefined],
]
for (const [name, keys, url, read] of REGISTRIES) {
  const out = {}
  for (const k of keys) {
    const res = await fetch(url(k), { headers: { "User-Agent": "portfolio-site-build" } })
    if (!res.ok) throw new Error(`${name} ${res.status} for ${k}`)
    const n = read(await res.json())
    if (typeof n !== "number") throw new Error(`${name} returned no count for ${k}`)
    out[k] = n
  }
  writeFileSync(`src/data/${name}.json`, JSON.stringify(out, null, 2) + "\n")
  console.log(`wrote ${name} counts for ${keys.length} packages to src/data/${name}.json`)
}
