import { ArrowDown01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link, useRouterState } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { isPathActive, isSectionActive, type NavLink, type NavSection, navEntries, visibleNavEntries } from "~/components/shell/nav.ts"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "~/components/ui/collapsible.tsx"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "~/components/ui/sidebar.tsx"
import { rolesOf, useAuthStore } from "~/features/auth/store.ts"

/** The `navigation` landmark lives on the inner `<nav>` — the Sidebar wrapper itself is layout, not semantics. */
export const AppSidebar = (): ReactElement => {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const session = useAuthStore((state) => state.session)
  const entries = visibleNavEntries(navEntries, rolesOf(session))

  return (
    <Sidebar>
      <SidebarContent>
        <nav aria-label={t(($) => $.nav.main)}>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {entries.map((entry) =>
                  entry.kind === "link" ? (
                    <NavLinkItem key={entry.key} entry={entry} pathname={pathname} />
                  ) : (
                    <NavSectionItem key={entry.key} entry={entry} pathname={pathname} />
                  ),
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </nav>
      </SidebarContent>
    </Sidebar>
  )
}

interface NavLinkItemProps {
  entry: NavLink
  pathname: string
}

const NavLinkItem = ({ entry, pathname }: NavLinkItemProps): ReactElement => {
  const { t } = useTranslation()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isPathActive(pathname, entry.to)} render={<Link to={entry.to} />}>
        <HugeiconsIcon icon={entry.icon} size={16} />
        <span>{t(entry.label)}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

interface NavSectionItemProps {
  entry: NavSection
  pathname: string
}

// Gotcha ui#9277: SidebarMenuButton's `tooltip` prop silently drops `render` — never combine them.
const NavSectionItem = ({ entry, pathname }: NavSectionItemProps): ReactElement => {
  const { t } = useTranslation()
  const active = isSectionActive(pathname, entry)

  return (
    <Collapsible defaultOpen={active} className="group/collapsible" render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton isActive={active} />}>
        <HugeiconsIcon icon={entry.icon} size={16} />
        <span>{t(entry.label)}</span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={16}
          className="ml-auto transition-transform group-data-[panel-open]/menu-button:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {entry.items.map((item) => (
            <SidebarMenuSubItem key={item.key}>
              <SidebarMenuSubButton isActive={isPathActive(pathname, item.to)} render={<Link to={item.to} />}>
                <span>{t(item.label)}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}
