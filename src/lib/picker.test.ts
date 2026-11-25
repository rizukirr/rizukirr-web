import { describe, expect, test } from "vitest"
import type { Repo, ShippedItem, Tab } from "../data/types"
import { withShipped } from "./picker"

const repo = (name: string) => ({ name }) as Repo
const tab = (key: string) => ({ key }) as Tab
const oss = (repo: string) => ({ kind: "oss", repo }) as ShippedItem
const work = { kind: "work" } as ShippedItem

describe("withShipped", () => {
  const out = withShipped([repo("a"), repo("b"), repo("c")], [work, oss("me/c"), oss("org/b")], [tab("now"), tab("c"), tab("b")])
  test("puts shipped repos first, in showcase order, and keeps the rest in place", () => {
    expect(out.map((r) => r.name)).toEqual(["c", "b", "a"])
  })
  test("attaches the matching tab by repo name, across owners", () => {
    expect(out.map((r) => r.shipped?.key)).toEqual(["c", "b", undefined])
  })
})
