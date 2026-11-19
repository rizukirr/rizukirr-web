import { describe, expect, test } from "vitest"
import type { GhRelease, GhRuns, ShippedItem } from "../data/types"
import { assertShippedKnown, axisLabels, buildReleases, laneTicks, loadProof, shortUrl, summarize } from "./proof"

const rel = (date: string | null, draft = false): GhRelease => ({ tag_name: "v1", published_at: date ? `${date}T00:00:00Z` : null, draft, assets: [] })
const runs = (conclusion: string | null, total = 1): GhRuns => ({ total_count: total, workflow_runs: total ? [{ conclusion }] : [] })
const now = new Date("2026-11-19T00:00:00Z")

describe("summarize", () => {
  test("keeps published release dates and skips drafts and undated releases", () => {
    expect(summarize([rel("2026-11-15"), rel("2026-12-01", true), rel(null), rel("2026-10-01")], runs("success")))
      .toEqual({ dates: ["2026-11-15", "2026-10-01"], ci: "success" })
  })
  test("reports no CI when the repo has no runs, failure for any unsuccessful run", () => {
    expect(summarize([], runs(null, 0)).ci).toBe("none")
    expect(summarize([], runs("failure")).ci).toBe("failure")
  })
})

describe("laneTicks", () => {
  test("places dates inside the last 12 months on a 0 to 1 scale, sorted", () => {
    const ticks = laneTicks(["2026-11-19", "2025-11-19", "2026-05-20"], now)
    expect(ticks[0]).toBe(0)
    expect(ticks.at(-1)).toBe(1)
    expect(ticks).toHaveLength(3)
    expect(ticks[1]!).toBeGreaterThan(0.49)
    expect(ticks[1]!).toBeLessThan(0.51)
  })
  test("drops releases older than 12 months or in the future", () => {
    expect(laneTicks(["2024-01-01", "2027-01-01"], now)).toEqual([])
  })
})

test("axisLabels runs from 12 months ago to the build month", () => {
  expect(axisLabels(now)).toEqual(["Nov 2025", "Feb 2026", "May 2026", "Aug 2026", "Nov 2026"])
})

test("shortUrl shows the last path segment, or the host for a bare domain", () => {
  expect(shortUrl("https://rizukirr.github.io/apic-web")).toBe("apic-web")
  expect(shortUrl("https://rizukirr.github.io/hyprsimple-web/")).toBe("hyprsimple-web")
  expect(shortUrl("https://muslimtify.org")).toBe("muslimtify.org")
})

describe("loadProof", () => {
  test("uses the snapshot when GitHub fails", async () => {
    const failing = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const out = await loadProof(["rizukirr/apic"], { "rizukirr/apic": { releases: [rel("2026-11-15")], runs: runs("success") } }, failing)
    expect(out["rizukirr/apic"]).toEqual({ dates: ["2026-11-15"], ci: "success" })
  })
})

test("assertShippedKnown throws for a repo that is not listed", () => {
  expect(() => assertShippedKnown(["rizukirr/apic", "rizukirr/gone"], ["apic"])).toThrow(/rizukirr\/gone/)
})

describe("buildReleases", () => {
  const items: ShippedItem[] = [
    { kind: "work", name: "App", side: "android", note: "work at SALT", text: "t", proof: ["UI revamp", "XML to Jetpack Compose"], store: "https://play.google.com/x" },
    { kind: "oss", name: "lib", repo: "rizukirr/lib", side: "systems", text: "t", getLabel: "$", get: "x" },
    { kind: "oss", name: "old", repo: "rizukirr/old", side: "linux", text: "t", getLabel: "$", get: "x" },
  ]
  const proofs = {
    "rizukirr/lib": { dates: ["2026-11-01", "2026-06-01", "2020-01-01"], ci: "success" as const },
    "rizukirr/old": { dates: ["2019-01-01"], ci: "none" as const },
  }
  const repos = [
    { name: "lib", url: "https://github.com/rizukirr/lib", homepage: "https://rizukirr.github.io/lib-web" },
    { name: "old", url: "https://github.com/rizukirr/old", homepage: "" },
  ]
  const out = buildReleases(items, proofs, repos, now)
  test("totals only releases inside the window", () => { expect(out.total).toBe(2) })
  test("pins work apps with their last proof word and store link", () => {
    expect(out.work).toEqual([{ name: "App", proof: "XML to Jetpack Compose", store: "https://play.google.com/x" }])
  })
  test("builds one lane per open source item, with a site only when there is a homepage", () => {
    expect(out.lanes.map((l) => [l.name, l.ticks.length, l.ci])).toEqual([["lib", 2, "success"], ["old", 0, "none"]])
    expect(out.lanes[0]?.site).toEqual({ href: "https://rizukirr.github.io/lib-web", text: "lib-web" })
    expect(out.lanes[1]?.site).toBeUndefined()
  })
})
