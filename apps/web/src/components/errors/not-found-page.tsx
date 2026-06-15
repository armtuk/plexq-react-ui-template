import { Link } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "~/components/ui/button.tsx"

export interface NotFoundPageProps {
  path?: string | undefined
}

/** 404 surface — reached via the `$` splat route (which names the path) or a programmatic `notFound()`. */
export const NotFoundPage = ({ path }: NotFoundPageProps): ReactElement => {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.errors.notFound.title)}</h1>
      <p className="text-sm text-muted-foreground">
        {path ? t(($) => $.errors.notFound.bodyWithPath, { path }) : t(($) => $.errors.notFound.body)}
      </p>
      <Button render={<Link to="/" />}>{t(($) => $.errors.notFound.home)}</Button>
    </div>
  )
}
