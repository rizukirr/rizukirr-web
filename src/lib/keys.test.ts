import { describe, expect, test } from "vitest"
import { actionFor } from "./keys"

const base = { typing: false, modifier: false, page: "home" as const }

describe("actionFor", () => {
  test("maps the global shortcuts", () => {
    expect(actionFor("r", base)).toBe("resume")
    expect(actionFor("e", base)).toBe("email")
    expect(actionFor("g", base)).toBe("github")
    expect(actionFor("/", base)).toBe("search")
    expect(actionFor("h", base)).toBe("help")
  })
  test("never fires while typing or with a modifier held", () => {
    expect(actionFor("r", { ...base, typing: true })).toBeNull()
    expect(actionFor("r", { ...base, modifier: true })).toBeNull()
  })
  test("q only goes back on a post", () => {
    expect(actionFor("q", base)).toBeNull()
    expect(actionFor("q", { ...base, page: "post" })).toBe("back")
  })
})
