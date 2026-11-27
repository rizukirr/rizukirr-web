import { expect, test } from "vitest"
import { coverOf } from "./cover"

test("takes the first raster image, from a tag or markdown", () => {
  expect(coverOf('intro\n<img width="1774" height="887" alt="Night study" src="/a.png" />\n![x](/b.png)'))
    .toEqual({ src: "/a.png", alt: "Night study", width: 1774, height: 887 })
  expect(coverOf("text ![A pipeline](/p.jpeg) more")).toEqual({ src: "/p.jpeg", alt: "A pipeline", width: 1600, height: 900 })
})

test("skips SVG diagrams and returns null without an image", () => {
  expect(coverOf('<img alt="d" src="/d.svg" />\n![c](/c.png)')?.src).toBe("/c.png")
  expect(coverOf("no pictures here")).toBeNull()
})
