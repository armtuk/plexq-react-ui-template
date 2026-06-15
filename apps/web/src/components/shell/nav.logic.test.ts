import { Building01Icon } from "@hugeicons/core-free-icons"
import { describe, expect, it } from "vitest"
import { isPathActive, isSectionActive, type NavSection, navEntries, visibleNavEntries } from "~/components/shell/nav.ts"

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

describe("visibleNavEntries", () => {
  const keysFor = (roles: ReadonlyArray<"admin" | "member">): string[] => visibleNavEntries(navEntries, roles).map((entry) => entry.key)

  it("shows the admin entry to admins", () => {
    expect(keysFor(["admin"])).toEqual(["dashboard", "admin", "company"])
  })

  it("hides the admin entry from members", () => {
    expect(keysFor(["member"])).toEqual(["dashboard", "company"])
  })

  it("hides the admin entry when unauthenticated", () => {
    expect(keysFor([])).toEqual(["dashboard", "company"])
  })

  it("drops a section entirely when every child is role-hidden", () => {
    const gated: NavSection = {
      kind: "section",
      key: "secrets",
      label: ($) => $.nav.company,
      icon: Building01Icon,
      items: [{ key: "vault", label: ($) => $.nav.about, to: "/about", requiredRole: "admin" }],
    }
    expect(visibleNavEntries([gated], ["member"])).toEqual([])
    expect(visibleNavEntries([gated], ["admin"])).toHaveLength(1)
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
