import type { ReactElement, ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { LanguageSwitcher } from "~/components/shell/language-switcher.tsx"
import { SidebarTrigger } from "~/components/ui/sidebar.tsx"

export interface HeaderProps {
  children?: ReactNode
}

/** Top chrome bar — rendered INSIDE SidebarInset so the banner landmark sits in the main column (shadcn-ui/ui#5629). */
export const Header = ({ children }: HeaderProps): ReactElement => {
  const { t } = useTranslation()
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger aria-label={t(($) => $.nav.toggleSidebar)} />
      <div aria-hidden="true" className="size-5 rounded bg-brand" />
      <span className="text-sm font-semibold">{t(($) => $.appName)}</span>
      <div className="flex-1" />
      {children}
      <LanguageSwitcher />
    </header>
  )
}
