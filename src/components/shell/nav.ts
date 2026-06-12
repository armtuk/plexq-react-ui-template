import { Building01Icon, DashboardSquare01Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import type { LinkProps } from "@tanstack/react-router"
import type common from "~/i18n/locales/en/common.json"

/** Labels are selectors (not key strings) because typed i18n runs in `enableSelector: "optimize"` mode. */
export type NavLabel = ($: typeof common) => string

export type NavTo = NonNullable<LinkProps["to"]>

export interface NavLink {
  kind: "link"
  key: string
  label: NavLabel
  icon: IconSvgElement
  to: NavTo
}

export interface NavSection {
  kind: "section"
  key: string
  label: NavLabel
  icon: IconSvgElement
  items: NavSubItem[]
}

export interface NavSubItem {
  key: string
  label: NavLabel
  to: NavTo
}

export type NavEntry = NavLink | NavSection

/** Nav is data rendered by one component — later page stories append their sections here. */
export const navEntries: NavEntry[] = [
  { kind: "link", key: "dashboard", label: ($) => $.nav.dashboard, icon: DashboardSquare01Icon, to: "/" },
  {
    kind: "section",
    key: "company",
    label: ($) => $.nav.company,
    icon: Building01Icon,
    items: [
      { key: "about", label: ($) => $.nav.about, to: "/about" },
      { key: "privacy", label: ($) => $.nav.privacy, to: "/privacy" },
    ],
  },
]

export const isPathActive = (pathname: string, to: NavTo): boolean => pathname === to || pathname.startsWith(`${to}/`)

export const isSectionActive = (pathname: string, section: NavSection): boolean =>
  section.items.some((item) => isPathActive(pathname, item.to))
