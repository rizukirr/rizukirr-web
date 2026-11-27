import { describe, expect, test } from "vitest"
import { loadCrates, loadJitpack, loadNpm, loadPub, loadPypi, npmRange } from "./counts"

const now = new Date("2026-11-22T00:00:00Z")

test("npmRange covers 530 days ending today", () => {
  expect(npmRange(now)).toBe("2025-06-10:2026-11-22")
})

describe("loadNpm", () => {
  test("returns counts keyed by package", async () => {
    const ok = (async (url: string) => new Response(JSON.stringify({ downloads: url.endsWith("/no-vibe") ? 1054 : 1633 }))) as unknown as typeof fetch
    expect(await loadNpm(["no-vibe", "@rizukirr/vibekit"], {}, now, ok)).toEqual({ "no-vibe": 1054, "@rizukirr/vibekit": 1633 })
  })
  test("uses the fallback on an HTTP error or a missing count", async () => {
    const bad = (async () => new Response("", { status: 503 })) as unknown as typeof fetch
    const empty = (async () => new Response(JSON.stringify({ error: "not found" }))) as unknown as typeof fetch
    expect(await loadNpm(["no-vibe"], { "no-vibe": 7 }, now, bad)).toEqual({ "no-vibe": 7 })
    expect(await loadNpm(["no-vibe"], { "no-vibe": 7 }, now, empty)).toEqual({ "no-vibe": 7 })
  })
})

describe("loadJitpack", () => {
  test("returns the last month's count", async () => {
    const ok = (async () => new Response(JSON.stringify({ week: 115, month: 704 }))) as unknown as typeof fetch
    expect(await loadJitpack(["com.github.rizukirr/audx-android"], {}, ok)).toEqual({ "com.github.rizukirr/audx-android": 704 })
  })
  test("uses the fallback on an HTTP error", async () => {
    const bad = (async () => new Response("", { status: 503 })) as unknown as typeof fetch
    expect(await loadJitpack(["x"], { x: 9 }, bad)).toEqual({ x: 9 })
  })
})

describe("registry counts", () => {
  const json = (body: unknown) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch
  test("crates.io reads the nested all-time count", async () => {
    expect(await loadCrates(["libmuslim-rs"], {}, json({ crate: { downloads: 84 } }))).toEqual({ "libmuslim-rs": 84 })
  })
  test("pub.dev reads the 30-day count", async () => {
    expect(await loadPub(["libmuslim"], {}, json({ downloadCount30Days: 25 }))).toEqual({ libmuslim: 25 })
  })
  test("pypistats sums the daily rows", async () => {
    expect(await loadPypi(["mmcli-dl"], {}, json({ data: [{ downloads: 3 }, { downloads: 4 }] }))).toEqual({ "mmcli-dl": 7 })
    expect(await loadPypi(["mmcli-dl"], { "mmcli-dl": 1 }, json({ error: "x" }))).toEqual({ "mmcli-dl": 1 })
  })
})
