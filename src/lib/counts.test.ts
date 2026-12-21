import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test } from "vitest"
import type { ShippedItem } from "../data/types"
import { countedOn, loadCounts } from "./counts"

const item = (over: object) => ({ kind: "oss", tab: "x", name: "x", repo: "o/x", side: "ai", text: "", getLabel: "", get: "", ...over }) as ShippedItem
const reply = (answer: (url: string) => Response) => (async (url: string) => answer(url)) as unknown as typeof fetch

test("countedOn lists the repo and every package", () => {
  expect(countedOn(item({ crate: ["a", "b"], flathub: "io.x" })).map((c) => c.key)).toEqual(["github:o/x", "crates:a", "crates:b", "flathub:io.x"])
})

test("loadCounts keeps each count with its period", async () => {
  const fetch = reply((url) => Response.json(url.includes("api.github.com") ? [{ draft: false, assets: [{ name: "x.zip", download_count: 5 }] }] : { week: 1, month: 7 }))
  expect(await loadCounts([item({ jitpack: "com.github.o/x" })], {}, { fetch })).toEqual({
    "github:o/x": { count: 5, period: "all-time" },
    "jitpack:com.github.o/x": { count: 7, period: "month" },
  })
})

test("a package that fails keeps its saved count, or is left out without one", async () => {
  const fetch = reply((url) => (url.includes("crates.io") ? Response.json({ crate: { downloads: 9 } }) : new Response("", { status: 503 })))
  const saved = { "github:o/x": { count: 3, period: "all-time" as const } }
  expect(await loadCounts([item({ crate: "x", pub: "x" })], saved, { fetch })).toEqual({
    "github:o/x": { count: 3, period: "all-time" },
    "crates:x": { count: 9, period: "all-time" },
  })
})

test("history gets fresh counts only", async () => {
  const dir = mkdtempSync(join(tmpdir(), "counts-"))
  const history = join(dir, "history.csv")
  try {
    const fetch = reply((url) => (url.includes("crates.io") ? Response.json({ crate: { downloads: 9 } }) : new Response("", { status: 503 })))
    await loadCounts([item({ crate: ["x", "y"] })], { "github:o/x": { count: 3, period: "all-time" } }, { fetch, history })
    const rows = readFileSync(history, "utf8").trimEnd().split("\n").slice(1).map((row) => row.split(",").slice(1).join(","))
    expect(rows.sort()).toEqual(["crates,x,9,all-time", "crates,y,9,all-time"])
  } finally {
    rmSync(dir, { recursive: true })
  }
})
