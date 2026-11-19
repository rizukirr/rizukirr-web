import { describe, expect, test } from "vitest"
import type { RawRepo } from "../data/types"
import { assertCategoriesKnown, loadRaw, normalize } from "./github"

const raw = (name: string, extra: Partial<RawRepo> = {}): RawRepo => ({
  name, description: `${name} desc`, stargazers_count: 0, forks_count: 0, language: "C",
  topics: [], pushed_at: "2026-01-01T00:00:00Z", fork: false, archived: false,
  html_url: `https://github.com/x/${name}`, ...extra,
})

describe("normalize", () => {
  test("drops forks, -web sites, the profile repo, .github and web", () => {
    const out = normalize(
      [raw("numc"), raw("llama.cpp", { fork: true }), raw("apic-web"), raw("rizukirr"), raw(".github"), raw("web")],
      { numc: "systems" },
    )
    expect(out.map((r) => r.name)).toEqual(["numc"])
  })
  test("puts a repo missing from categories in other", () => {
    expect(normalize([raw("brand-new")], {})[0]?.category).toBe("other")
  })
  test("sorts by stars, then by most recent push", () => {
    const out = normalize(
      [raw("a", { stargazers_count: 1 }), raw("b", { stargazers_count: 5 }), raw("c", { stargazers_count: 1, pushed_at: "2026-06-01T00:00:00Z" })],
      {},
    )
    expect(out.map((r) => r.name)).toEqual(["b", "c", "a"])
  })
})

describe("assertCategoriesKnown", () => {
  test("throws when categories name a repo GitHub does not have", () => {
    expect(() => assertCategoriesKnown([raw("numc")], { numc: "systems", gone: "ai" })).toThrow(/gone/)
  })
  test("passes when every category name exists", () => {
    expect(() => assertCategoriesKnown([raw("numc")], { numc: "systems" })).not.toThrow()
  })
})

describe("loadRaw", () => {
  test("returns the fallback when the fetch fails", async () => {
    const failing = (async () => { throw new Error("offline") }) as unknown as typeof fetch
    const fallback = [raw("numc")]
    expect(await loadRaw(fallback, failing)).toBe(fallback)
  })
  test("returns the fallback on a non-2xx response", async () => {
    const limited = (async () => new Response("", { status: 403 })) as unknown as typeof fetch
    const fallback = [raw("numc")]
    expect(await loadRaw(fallback, limited)).toBe(fallback)
  })
})
