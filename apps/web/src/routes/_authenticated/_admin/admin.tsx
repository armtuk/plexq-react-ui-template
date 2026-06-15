import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"

const AdminPage = (): ReactElement => {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.admin.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.admin.intro)}</p>
    </div>
  )
}

export const Route = createFileRoute("/_authenticated/_admin/admin")({ component: AdminPage })
