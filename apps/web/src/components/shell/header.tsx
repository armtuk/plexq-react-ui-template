import { Logout01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useNavigate, useRouter } from "@tanstack/react-router"
import type { ReactElement, ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { LanguageSwitcher } from "~/components/shell/language-switcher.tsx"
import { Button } from "~/components/ui/button.tsx"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "~/components/ui/dropdown-menu.tsx"
import { SidebarTrigger } from "~/components/ui/sidebar.tsx"
import { auth } from "~/features/auth/auth.ts"
import type { Session } from "~/features/auth/schema.ts"
import { useAuthStore } from "~/features/auth/store.ts"

export interface HeaderProps {
  children?: ReactNode
}

/** Top chrome bar — rendered INSIDE SidebarInset so the banner landmark sits in the main column (shadcn-ui/ui#5629). */
export const Header = ({ children }: HeaderProps): ReactElement => {
  const { t } = useTranslation()
  const session = useAuthStore((state) => state.session)
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger aria-label={t(($) => $.nav.toggleSidebar)} />
      <div aria-hidden="true" className="size-5 rounded bg-brand" />
      <span className="text-sm font-semibold">{t(($) => $.appName)}</span>
      <div className="flex-1" />
      {children}
      <LanguageSwitcher />
      {session === null ? null : <UserMenu session={session} />}
    </header>
  )
}

const UserMenu = ({ session }: { session: Session }): ReactElement => {
  const { t } = useTranslation()
  const router = useRouter()
  const navigate = useNavigate()
  const logout = async (): Promise<void> => {
    await auth.logout()
    await router.invalidate()
    await navigate({ to: "/login" })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" aria-label={t(($) => $.account.menuLabel, { name: session.user.name })} />}>
        {session.user.name}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => void logout()}>
          <HugeiconsIcon icon={Logout01Icon} size={16} />
          {t(($) => $.account.logout)}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
