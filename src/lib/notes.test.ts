import { describe, expect, test } from "vitest"
import { progressLabel } from "./progress"
import { readingMinutes } from "./reading"

describe("readingMinutes", () => {
  test("never reports zero minutes", () => { expect(readingMinutes("")).toBe(1) })
  test("rounds up partial minutes", () => { expect(readingMinutes("word ".repeat(201))).toBe(2) })
})

describe("progressLabel", () => {
  test("starts at line 1 at the top of the page", () => {
    expect(progressLabel(0, 800, 4000, 200)).toMatch(/^lines 1-/)
  })
  test("reaches the last line and 100% at the bottom", () => {
    expect(progressLabel(3200, 800, 4000, 200)).toMatch(/-200\/200 100%$/)
  })
  test("never goes past the total", () => {
    expect(progressLabel(9999, 800, 4000, 200)).toMatch(/-200\/200 100%$/)
  })
})
