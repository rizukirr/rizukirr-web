import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ShippedItem } from "../data/types"
import { assertShippedKnown, axisLabels, buildShipped, laneTicks, loadProof, stripScheme, summarize } from "./proof"

const rel = (tag: string, date: string | null, downloads: number[] = [], draft = false): GhRelease =>
  ({ tag_name: tag, published_at: date ? `${date}T00:00:00Z` : null, draft, assets: downloads.map((d) => ({ download_count: d })) })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const now = new Date("2026-11-20T00:00:00Z")

describe("summarize", () => {
  test("skips drafts, sums downloads, keeps dates and the newest tag", () => {
    expect(summarize([rel("v9", "2026-12-01", [99], true), rel("v2", "2026-11-15", [10, 5]), rel("v1", "2026-10-01", [3])], runs("success")))
      .toEqual({ dates: ["2026-11-15", "2026-10-01"], downloads: 18, latestTag: "v2", ci: "success" })
  })
  test("reports no CI when there are no runs, failure for an unsuccessful run", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

test("laneTicks keeps only the last 12 months, on a 0 to 1 scale", () => {
  expect(laneTicks(["2026-11-20", "2025-11-20", "2024-01-01"], now)).toEqual([0, 1])
})

test("axisLabels gives 12 months ago, 6 months ago and the build month", () => {
  expect(axisLabels(now)).toEqual(["Nov 2025", "May 2026", "Nov 2026"])
})

test("stripScheme drops the scheme and a trailing slash", () => {
  expect(stripScheme("https://rizukirr.github.io/hyprsimple-web/")).toBe("rizukirr.github.io/hyprsimple-web")
  expect(stripScheme("https://muslimtify.org")).toBe("muslimtify.org")
})

test("loadProof uses the snapshot when GitHub fails", async () => {
  const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
  const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("v1.1.0", "2026-11-15", [7])], runs: runs("success") } }, failing)
  expect(out["rizukirr/apic"]).toEqual({ dates: ["2026-11-15"], downloads: 7, latestTag: "v1.1.0", ci: "success" })
})

test("assertShippedKnown throws for a repo that is not listed", () => {
  expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
})

describe("buildShipped", () => {
  const items: ShippedItem[] = [
    { kind: "work", tab: "now", name: "App", side: "android", note: "work at SALT", text: "t",
      headline: { value: "from scratch", label: "built" }, details: [["built at", "SALT"], ["status", "live on Google Play"]], store: "https://play.google.com/x" },
    { kind: "oss", tab: "dl", name: "dl", repo: "rizukirr/dl", side: "systems", text: "t", getLabel: "$", get: "x" },
    { kind: "oss", tab: "lib", name: "lib", repo: "rizukirr/lib", side: "android", text: "t", getLabel: "gradle", get: 'impl("x:{tag}")' },
  ]
  const proofs = {
    "rizukirr/dl": { dates: ["2026-11-01", "2026-05-01"], downloads: 4598, latestTag: "v0.4.5", ci: "success" as const },
    "rizukirr/lib": { dates: ["2026-10-07"], downloads: 0, latestTag: "v3.0.0", ci: "none" as const },
  }
  const repos = [
    { name: "dl", url: "https://github.com/rizukirr/dl", homepage: "https://dl.org", stars: 20, forks: 1 },
    { name: "lib", url: "https://github.com/rizukirr/lib", homepage: "", stars: 16, forks: 2 },
  ]
  const out = buildShipped(items, proofs, repos, now)
  const [work, dl, lib] = out.tabs
  test("sums totals over open source tabs only", () => {
    expect(out.totals).toEqual({ downloads: 4598, stars: 36, forks: 3, releases: 3 })
  })
  test("work tabs keep their phrase, mark the status line ok and link to the store", () => {
    expect(work?.headline).toEqual({ value: "from scratch", label: "built" })
    expect(work?.stats.at(-1)).toEqual({ label: "status", value: "live on Google Play", tone: "ok" })
    expect(work?.store).toBe("https://play.google.com/x")
  })
  test("downloads lead when GitHub counts any, with the full stat list", () => {
    expect(dl?.headline).toEqual({ value: "4,598", label: "downloads" })
    expect(dl?.stats.map((s) => s.value)).toEqual(["★ 20", "⑂ 1", "2", "v0.4.5, 2026-11-01", "passing"])
    expect(dl?.links.map((l) => l.label)).toEqual(["site", "repo"])
  })
  test("stars lead when there are no downloads, and missing CI adds no tests line", () => {
    expect(lib?.headline).toEqual({ value: "16", label: "stars" })
    expect(lib?.stats.map((s) => s.label)).toEqual(["stars", "forks", "releases", "latest"])
    expect(lib?.links.map((l) => l.label)).toEqual(["repo"])
    expect(lib?.get?.text).toBe('impl("x:v3.0.0")')
  })
})

test("{version} is the latest tag without its v", () => {
  const item: ShippedItem = { kind: "oss", tab: "kt", name: "kt", repo: "o/kt", side: "android", text: "t", getLabel: "gradle", get: 'impl("g:a:{version}")' }
  const proofs = { "o/kt": { dates: ["2026-11-01"], downloads: 0, latestTag: "v0.1.0", ci: "success" as const } }
  expect(buildShipped([item], proofs, [], now).tabs[0]?.get?.text).toBe('impl("g:a:0.1.0")')
})

describe("buildShipped with npm counts", () => {
  const items: ShippedItem[] = [{ kind: "oss", tab: "nv", name: "nv", repo: "rizukirr/nv", side: "ai", text: "t", getLabel: "$", get: "x", npm: "nv" }]
  const proofs = { "rizukirr/nv": { dates: ["2026-11-13"], downloads: 0, latestTag: "v4.1.0", ci: "success" as const } }
  const repos = [{ name: "nv", url: "https://github.com/rizukirr/nv", homepage: "", stars: 49, forks: 1 }]
  test("registry downloads lead when GitHub counts none, and join the total", () => {
    const out = buildShipped(items, proofs, repos, now, { nv: 1054 })
    expect(out.tabs[0]?.headline).toEqual({ value: "1,054", label: "downloads" })
    expect(out.totals.downloads).toBe(1054)
  })
  test("without an npm count the tab falls back to stars", () => {
    expect(buildShipped(items, proofs, repos, now, {}).tabs[0]?.headline).toEqual({ value: "49", label: "stars" })
  })
})

describe("buildShipped with several crates", () => {
  const items: ShippedItem[] = [{ kind: "oss", tab: "fr", name: "fr", repo: "rizukirr/fr", side: "ai", text: "t", getLabel: "$", get: "x", crate: ["fr", "fr-sqlx"] }]
  const proofs = { "rizukirr/fr": { dates: ["2026-12-03"], downloads: 5, latestTag: "v0.7.2", ci: "success" as const } }
  const repos = [{ name: "fr", url: "https://github.com/rizukirr/fr", homepage: "", stars: 2, forks: 0 }]
  test("every listed crate and the GitHub release downloads add up", () => {
    const out = buildShipped(items, proofs, repos, now, {}, {}, { fr: 49, "fr-sqlx": 3, "fr-macros": 113 })
    expect(out.tabs[0]?.headline).toEqual({ value: "57", label: "downloads" })
    expect(out.totals.downloads).toBe(57)
  })
})

describe("buildShipped with JitPack counts", () => {
  const items: ShippedItem[] = [{ kind: "oss", tab: "ax", name: "ax", repo: "rizukirr/ax", side: "android", text: "t", getLabel: "$", get: "x", jitpack: "com.github.rizukirr/ax" }]
  const proofs = { "rizukirr/ax": { dates: ["2026-10-07"], downloads: 0, latestTag: "v3.0.0", ci: "none" as const } }
  const repos = [{ name: "ax", url: "https://github.com/rizukirr/ax", homepage: "", stars: 16, forks: 2 }]
  test("last month's count leads but stays out of the all-time total", () => {
    const out = buildShipped(items, proofs, repos, now, {}, { "com.github.rizukirr/ax": 704 })
    expect(out.tabs[0]?.headline).toEqual({ value: "704", label: "downloads last month" })
    expect(out.totals.downloads).toBe(0)
  })
})
