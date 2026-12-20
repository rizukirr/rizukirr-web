import { describe, expect, test } from "vitest"
import { nextNumber, nowIso, numberedSlug } from "./rizukirr.mjs"

describe("nowIso", () => {
  test("formats UTC ISO timestamp without milliseconds so same-day posts sort cleanly", () => {
    expect(nowIso(new Date("2026-12-20T15:43:37.123Z"))).toBe("2026-12-20T15:43:37Z")
  })
})

describe("nextNumber", () => {
  test("starts at 1 for an empty or new series folder", () => {
    expect(nextNumber([])).toBe(1)
    expect(nextNumber(["init.md"])).toBe(1)
  })

  test("counts existing unnumbered general notes and ignores subdirectories", () => {
    expect(nextNumber(["a.md", "b.md", "c.md", "d.md", "terminal"])).toBe(5)
  })

  test("advances past the highest numeric prefix even when earlier numbers were removed", () => {
    expect(nextNumber(["init.md", "01-intro.md", "05-advanced.md"])).toBe(6)
  })
})

describe("numberedSlug", () => {
  test("pads single-digit numbers to two digits", () => {
    expect(numberedSlug("hello-world", 1)).toBe("01-hello-world")
    expect(numberedSlug("hello-world", 12)).toBe("12-hello-world")
  })

  test("does not double-prefix a slug that already starts with a number", () => {
    expect(numberedSlug("08-custom", 8)).toBe("08-custom")
  })
})
