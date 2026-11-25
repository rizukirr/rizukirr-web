import { describe, expect, test } from "vitest"
import { parseTags, tagColor, tagCounts, tagHref } from "./tags"

describe("parseTags", () => {
  test("splits a comma list", () => { expect(parseTags("systems, terminal, c")).toEqual(["systems", "terminal", "c"]) })
  test("accepts a YAML list", () => { expect(parseTags(["Systems", " C "])).toEqual(["systems", "c"]) })
  test("drops blanks and duplicates, dashes spaces", () => { expect(parseTags("a,, A, low level")).toEqual(["a", "low-level"]) })
})

describe("tagColor", () => {
  test("keeps the original colors", () => {
    expect(tagColor("mobile")).toBe("var(--green)")
    expect(tagColor("systems")).toBe("var(--magenta)")
  })
  test("is stable for new tags", () => { expect(tagColor("terminal")).toBe(tagColor("terminal")) })
})

describe("tagCounts", () => {
  test("orders by use, then name", () => {
    expect(tagCounts([["c", "systems"], ["systems"], ["b"]])).toEqual([["systems", 2], ["b", 1], ["c", 1]])
  })
})

describe("tagHref", () => {
  test("links to the notes list filtered by the tag", () => { expect(tagHref("c++")).toBe("/blog/?tag=c%2B%2B") })
})
