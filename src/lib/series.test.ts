import { describe, expect, test } from "vitest"
import { groupSeries, humanize, seriesId, seriesInfo } from "./series"

const n = (id: string, date: string, series?: string, part?: number) => ({ id, data: { date: new Date(date), series, part } })

describe("seriesId", () => {
  test("is the folder", () => { expect(seriesId("tui/01-intro")).toBe("tui") })
  test("is undefined for a standalone note", () => { expect(seriesId("intro")).toBeUndefined() })
})

describe("humanize", () => {
  test("turns a slug into words", () => { expect(humanize("terminal-ui-in-c")).toBe("Terminal ui in c") })
})

describe("groupSeries", () => {
  const notes = [n("solo", "2026-01-01"), n("tui/b", "2026-02-01"), n("tui/c", "2026-03-01", "Terminal UI in C"), n("tui/a", "2026-02-01")]
  const tui = groupSeries(notes).get("tui")!
  test("skips standalone notes", () => { expect([...groupSeries(notes).keys()]).toEqual(["tui"]) })
  test("orders by date, then file name", () => { expect(tui.parts.map((p) => p.id)).toEqual(["tui/a", "tui/b", "tui/c"]) })
  test("takes the title from any part", () => { expect(tui.title).toBe("Terminal UI in C") })
  test("orders by part: before date and name", () => {
    const parts = groupSeries([n("s/z", "2026-01-01", undefined, 1), n("s/a", "2026-01-01", undefined, 2)]).get("s")!.parts
    expect(parts.map((p) => p.id)).toEqual(["s/z", "s/a"])
  })
  test("falls back to the folder name", () => { expect(groupSeries([n("my-series/x", "2026-01-01")]).get("my-series")!.title).toBe("My series") })
})

describe("seriesInfo", () => {
  const p = (id: string, date: string, tag: string[], summary = "") => ({ id, data: { date: new Date(date), tag, summary } })
  const s = { id: "tui", title: "TUI", description: "", parts: [p("tui/a", "2026-01-05", ["c", "tui"], ""), p("tui/b", "2026-03-01", ["c"], "Second summary"), p("tui/c", "2026-02-01", ["c", "ansi"])] }
  const info = seriesInfo(s)
  test("spans the earliest to the latest part", () => {
    expect(info.from.toISOString().slice(0, 10)).toBe("2026-01-05")
    expect(info.to.toISOString().slice(0, 10)).toBe("2026-03-01")
  })
  test("lists every tag, most used first", () => { expect(info.tags).toEqual(["c", "ansi", "tui"]) })
  test("describes it with the first non-empty summary", () => { expect(info.description).toBe("Second summary") })
})

describe("init.md", () => {
  const notes = [{ id: "tui/a", data: { date: new Date("2026-01-01"), series: "From a part" } }]
  test("its name beats a part's series field", () => {
    expect(groupSeries(notes, new Map([["tui", { name: "From init", description: "About it" }]])).get("tui")!.title).toBe("From init")
  })
  test("its description is the series description", () => {
    expect(groupSeries(notes, new Map([["tui", { name: "X", description: "About it" }]])).get("tui")!.description).toBe("About it")
  })
  test("without it, nothing changes", () => {
    const s = groupSeries(notes).get("tui")!
    expect([s.title, s.description]).toEqual(["From a part", ""])
  })
  test("seriesInfo prefers it over the first summary", () => {
    const s = { id: "t", title: "T", description: "Series text", parts: [{ id: "t/a", data: { date: new Date("2026-01-01"), tag: ["c"], summary: "Part text" } }] }
    expect(seriesInfo(s).description).toBe("Series text")
  })
})
