import { describe, expect, test } from "vitest"
import { groupSeries, humanize, seriesId } from "./series"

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
