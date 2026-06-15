import { Building01Icon, DashboardSquare01Icon, ShieldUserIcon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import type { LinkProps } from "@tanstack/react-router"
import type { UserRole } from "~/features/users/schema.ts"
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
  requiredRole?: UserRole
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
  requiredRole?: UserRole
}

export type NavEntry = NavLink | NavSection

/** Nav is data rendered by one component — later page stories append their sections here. */
export const navEntries: NavEntry[] = [
  { kind: "link", key: "dashboard", label: ($) => $.nav.dashboard, icon: DashboardSquare01Icon, to: "/" },
  { kind: "link", key: "admin", label: ($) => $.nav.admin, icon: ShieldUserIcon, to: "/admin", requiredRole: "admin" },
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

/** Defense in depth, half one: chrome never offers routes the roles can't reach (the route guard is the other half). */
export const visibleNavEntries = (entries: NavEntry[], roles: ReadonlyArray<UserRole>): NavEntry[] =>
  entries.flatMap((entry): NavEntry[] =>
    entry.kind === "link" ? (roleAllows(entry.requiredRole, roles) ? [entry] : []) : visibleSection(entry, roles),
  )

const visibleSection = (section: NavSection, roles: ReadonlyArray<UserRole>): NavSection[] => {
  const items = section.items.filter((item) => roleAllows(item.requiredRole, roles))
  return items.length === 0 ? [] : [{ ...section, items }]
}

const roleAllows = (required: UserRole | undefined, roles: ReadonlyArray<UserRole>): boolean =>
  required === undefined || roles.includes(required)

export const isPathActive = (pathname: string, to: NavTo): boolean => pathname === to || pathname.startsWith(`${to}/`)

export const isSectionActive = (pathname: string, section: NavSection): boolean =>
  section.items.some((item) => isPathActive(pathname, item.to))
