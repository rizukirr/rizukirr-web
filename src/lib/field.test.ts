import { describe, expect, test } from "vitest"
import { FIELD, RAMP, ageRipples, baseIntensity, glyphFor, hash, lens, ring } from "./field"

describe("field", () => {
  test("hash is deterministic and in 0..1", () => {
    expect(hash(3, 7)).toBe(hash(3, 7))
    expect(hash(3, 7)).not.toBe(hash(7, 3))
    for (let i = 0; i < 200; i++) {
      const h = hash(i, i * 3 - 50)
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThan(1)
    }
  })

  test("glyphFor maps the ends of the ramp and clamps", () => {
    expect(glyphFor(0)).toBe(" ")
    expect(glyphFor(1)).toBe(RAMP[RAMP.length - 1])
    expect(glyphFor(-3)).toBe(" ")
    expect(glyphFor(9)).toBe("@")
  })

  test("the initials are always drawn, and the texture thins below the hero", () => {
    for (let c = 0; c < 50; c++) expect(baseIntensity(c, 5, 40, 1)).toBeGreaterThan(0.4)
    const lit = (row: number) => { let n = 0; for (let c = 0; c < 2000; c++) if (baseIntensity(c, row, 40, 0) > 0) n++; return n }
    expect(lit(2)).toBeGreaterThan(lit(200) * 2)
    expect(lit(200)).toBeGreaterThan(0)
  })

  test("lens is strongest at the cursor and zero at the radius", () => {
    expect(lens(0)).toBe(1)
    expect(lens(FIELD.lensRadius)).toBe(0)
    expect(lens(FIELD.lensRadius / 2)).toBeCloseTo(0.25)
  })

  test("a ripple ring travels outward and fades", () => {
    const at = 0.2 * FIELD.rippleSpeed
    expect(ring(at, 0.2)).toBeGreaterThan(0.8)
    expect(ring(0, 0.2)).toBe(0)
    expect(ring(at, FIELD.rippleLife)).toBe(0)
    expect(ageRipples([{ x: 0, y: 0, age: 0 }, { x: 0, y: 0, age: FIELD.rippleLife - 0.01 }], 0.05)).toHaveLength(1)
  })
})
