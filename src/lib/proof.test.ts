import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ProofRaw, ShippedItem } from "../data/types"
import { assertShippedKnown, buildShipped, loadProof, proofFacts, summarize } from "./proof"

const rel = (tag: string, date: string, downloads: number[], draft = false): GhRelease =>
  ({ tag_name: tag, published_at: `${date}T00:00:00Z`, draft, assets: downloads.map((d) => ({ download_count: d })) })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const texts = (p: ProofRaw | undefined, stars: number) => proofFacts(p, stars).map((f) => `${f.num ? `${f.num} ` : ""}${f.text}`)

describe("summarize", () => {
  test("skips drafts, sums downloads, takes the newest tag", () => {
    const s = summarize([rel("v0.0.9", "2026-12-01", [99], true), rel("v1.1.0", "2026-11-15", [10, 5]), rel("v1.0.0", "2026-10-01", [3])], runs("success"))
    expect(s).toEqual({ releases: 2, latestTag: "v1.1.0", latestDate: "2026-11-15", downloads: 18, ci: "success" })
  })
  test("reports no CI when the repo has no runs", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
  })
  test("reports failure for any finished run that did not succeed", () => {
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

describe("proofFacts", () => {
  test("downloads, releases, latest and passing tests, without stars", () => {
    const p: ProofRaw = { releases: 23, latestTag: "v0.4.5", latestDate: "2026-11-10", downloads: 4588, ci: "success" }
    expect(texts(p, 20)).toEqual(["4,588 downloads", "23 releases", "latest v0.4.5, 2026-11-10", "tests passing"])
  })
  test("shows stars when there are no downloads, and nothing for missing CI", () => {
    const p: ProofRaw = { releases: 14, latestTag: "v3.0.0", latestDate: "2026-10-07", downloads: 0, ci: "none" }
    expect(texts(p, 16)).toEqual(["16 stars", "14 releases", "latest v3.0.0, 2026-10-07"])
  })
  test("marks failing tests with the bad tone", () => {
    const p: ProofRaw = { releases: 1, latestTag: "v0.1.0", latestDate: "2026-01-01", downloads: 0, ci: "failure" }
    expect(proofFacts(p, 0).at(-1)).toEqual({ text: "tests failing", tone: "bad" })
    expect(texts(p, 0)).toContain("1 release")
  })
  test("omits release facts when there are no releases and never shows zero", () => {
    const p: ProofRaw = { releases: 0, latestTag: null, latestDate: null, downloads: 0, ci: "none" }
    expect(texts(p, 0)).toEqual([])
  })
})

describe("loadProof", () => {
  test("uses the snapshot when GitHub fails", async () => {
    const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("v1.1.0", "2026-11-15", [7])], runs: runs("success") } }, failing)
    expect(out["rizukirr/apic"]?.downloads).toBe(7)
  })
})

describe("assertShippedKnown", () => {
  test("throws for a repo that is not listed", () => {
    expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
  })
})

describe("buildShipped", () => {
  const items: ShippedItem[] = [
    { kind: "work", name: "App", side: "android", note: "work at SALT", text: "t", proof: ["built from scratch"], store: "https://play.google.com/x" },
    { kind: "oss", name: "lib", repo: "rizukirr/lib", side: "android", text: "t", extra: ["on JitPack"], getLabel: "gradle", get: 'impl("x:{tag}")' },
  ]
  const proofs = { "rizukirr/lib": { releases: 2, latestTag: "v2.0.0", latestDate: "2026-01-01", downloads: 0, ci: "none" as const } }
  test("work apps link to Google Play and say they are live", () => {
    const [work] = buildShipped(items, proofs, [])
    expect(work?.get).toEqual({ href: "https://play.google.com/x", text: "Get it on Google Play" })
    expect(work?.facts.map((f) => f.text)).toEqual(["built from scratch", "live on Google Play"])
  })
  test("open source items fill the latest tag into the install line", () => {
    const [, lib] = buildShipped(items, proofs, [{ name: "lib", stars: 3, homepage: "" }])
    expect(lib?.get.text).toBe('impl("x:v2.0.0")')
    expect(lib?.facts.map((f) => f.text)).toEqual(["stars", "releases", "latest v2.0.0, 2026-01-01", "on JitPack"])
    expect(lib?.site).toBeUndefined()
  })
  test("adds a site link from the GitHub homepage, shown without the scheme", () => {
    const [, lib] = buildShipped(items, proofs, [{ name: "lib", stars: 0, homepage: "https://rizukirr.github.io/lib-web/" }])
    expect(lib?.site).toEqual({ href: "https://rizukirr.github.io/lib-web/", text: "rizukirr.github.io/lib-web" })
  })
})
