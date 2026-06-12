import { Building01Icon } from "@hugeicons/core-free-icons"
import { describe, expect, it } from "vitest"
import { isPathActive, isSectionActive, type NavSection } from "~/components/shell/nav.ts"

const companySection: NavSection = {
  kind: "section",
  key: "company",
  label: ($) => $.nav.company,
  icon: Building01Icon,
  items: [
    { key: "about", label: ($) => $.nav.about, to: "/about" },
    { key: "privacy", label: ($) => $.nav.privacy, to: "/privacy" },
  ],
}

describe("isPathActive", () => {
  it("matches an exact path", () => {
    expect(isPathActive("/about", "/about")).toBe(true)
  })

  it("matches a nested child path", () => {
    expect(isPathActive("/about/team", "/about")).toBe(true)
  })

  it("rejects a sibling that merely shares a prefix", () => {
    expect(isPathActive("/about-us", "/about")).toBe(false)
  })

  it("does not treat the root link as active for every path", () => {
    expect(isPathActive("/about", "/")).toBe(false)
    expect(isPathActive("/", "/")).toBe(true)
  })
})

describe("isSectionActive", () => {
  it("is active when the path is an exact child", () => {
    expect(isSectionActive("/about", companySection)).toBe(true)
  })

  it("is active when the path is nested under a child", () => {
    expect(isSectionActive("/privacy/cookies", companySection)).toBe(true)
  })

  it("is inactive for a path outside the section", () => {
    expect(isSectionActive("/", companySection)).toBe(false)
  })
})
