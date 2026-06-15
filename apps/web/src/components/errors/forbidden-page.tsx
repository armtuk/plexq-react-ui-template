import { Link } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "~/components/ui/button.tsx"

/** 403 surface — auth stories route here when a gate denies access. */
export const ForbiddenPage = (): ReactElement => {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.errors.forbidden.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.errors.forbidden.body)}</p>
      <Button render={<Link to="/" />}>{t(($) => $.errors.forbidden.home)}</Button>
    </div>
  )
}
