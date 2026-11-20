import { expect, test } from "vitest"
import { digitIndex, nextIndex } from "./tabs"

test("arrows wrap around both ends", () => {
  expect(nextIndex("ArrowRight", 7, 8)).toBe(0)
  expect(nextIndex("ArrowLeft", 0, 8)).toBe(7)
})
test("Home and End jump to the ends, other keys do nothing", () => {
  expect(nextIndex("Home", 5, 8)).toBe(0)
  expect(nextIndex("End", 0, 8)).toBe(7)
  expect(nextIndex("Tab", 3, 8)).toBeNull()
})
test("digit keys pick a tab by its number", () => {
  expect(digitIndex("1", 8)).toBe(0)
  expect(digitIndex("8", 8)).toBe(7)
  expect(digitIndex("9", 8)).toBeNull()
  expect(digitIndex("0", 8)).toBeNull()
  expect(digitIndex("x", 8)).toBeNull()
})
