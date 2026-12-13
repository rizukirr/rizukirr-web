import { describe, expect, test } from "vitest"
import type { Repo } from "../data/types"
import { countLabel, inCategory, matches, pageOf } from "./filter"

const r = (name: string, category: Repo["category"], description = "", topics: string[] = []) =>
  ({ name, category, description, topics }) as Pick<Repo, "name" | "description" | "topics" | "category">

const fixture = [
  r("droid-nvim", "mobile", "Android Development on Neovim!", ["neovim"]),
  r("audx-android", "mobile", "Real-time audio denoising for Android", ["rnnoise"]),
  r("audx-kmp", "mobile", "KMP library for real-time audio denoising"),
  r("libmuslim-android", "mobile", "Prayer times for Android"),
  r("jdart", "mobile", "JSON to Dart classes"),
  r("libmuslim-dart", "mobile", "Dart binding for libmuslim"),
  r("numc", "systems", "Tensor library in C", ["simd", "tensor"]),
]

describe("matches", () => {
  test("denois in mobile matches exactly the two audx repos", () => {
    const shown = fixture.filter((x) => matches(x, "denois", "mobile"))
    expect(shown.map((x) => x.name)).toEqual(["audx-android", "audx-kmp"])
    expect(countLabel(shown.length, inCategory(fixture, "mobile"))).toBe("2/6")
  })
  test("matches by topic", () => {
    expect(fixture.filter((x) => matches(x, "simd", "all")).map((x) => x.name)).toEqual(["numc"])
  })
  test("is case-insensitive and needs every term", () => {
    expect(matches(fixture[1]!, "AUDIO android", "all")).toBe(true)
    expect(matches(fixture[1]!, "audio rust", "all")).toBe(false)
  })
  test("empty query shows the whole category", () => {
    expect(fixture.filter((x) => matches(x, "  ", "systems")).length).toBe(inCategory(fixture, "systems"))
  })
})

describe("published filter", () => {
  const withShipped = [{ ...fixture[1]!, shipped: true }, fixture[6]!]
  test("keeps only published repos", () => {
    expect(withShipped.filter((x) => matches(x, "", "published")).map((x) => x.name)).toEqual(["audx-android"])
    expect(inCategory(withShipped, "published")).toBe(1)
  })
})

test("pageOf cuts 20 rows per page and stays in range", () => {
  expect(pageOf(1, 45)).toEqual({ page: 1, pages: 3, from: 0, to: 20 })
  expect(pageOf(3, 45)).toEqual({ page: 3, pages: 3, from: 40, to: 45 })
  expect(pageOf(9, 40)).toEqual({ page: 2, pages: 2, from: 20, to: 40 })
  expect(pageOf(0, 0)).toEqual({ page: 1, pages: 1, from: 0, to: 0 })
})
