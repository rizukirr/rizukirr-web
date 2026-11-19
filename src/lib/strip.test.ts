import { expect, test } from "vitest"
import { panelIndex } from "./strip"

test("starts at the first panel", () => { expect(panelIndex(0, 380, 8)).toBe(0) })
test("rounds to the nearest snapped panel", () => {
  expect(panelIndex(379, 380, 8)).toBe(1)
  expect(panelIndex(170, 380, 8)).toBe(0)
})
test("never passes the last panel", () => { expect(panelIndex(99999, 380, 8)).toBe(7) })
test("survives a zero width before layout", () => { expect(panelIndex(100, 0, 8)).toBe(0) })
