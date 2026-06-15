import { type ErrorComponentProps, useRouter } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "~/components/ui/button.tsx"

/**
 * Router-level error surface. Retry must invalidate BEFORE reset — reset alone
 * re-renders against the stale failed data and the error immediately recurs.
 */
export const ErrorPage = ({ error, reset }: ErrorComponentProps): ReactElement => {
  const { t } = useTranslation()
  const router = useRouter()
  const retry = (): void => {
    void router.invalidate()
    reset()
  }

  return (
    <div role="alert" className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.errors.errorPage.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.errors.errorPage.body)}</p>
      <div className="flex gap-2">
        <Button onClick={retry}>{t(($) => $.errors.errorPage.retry)}</Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          {t(($) => $.errors.errorPage.reload)}
        </Button>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">{t(($) => $.errors.errorPage.detail)}</summary>
        <pre className="mt-2 whitespace-pre-wrap">{error.stack ?? error.message}</pre>
      </details>
    </div>
  )
}
