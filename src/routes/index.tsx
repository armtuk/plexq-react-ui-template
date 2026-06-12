import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "~/components/ui/button.tsx"

// Dashboard stub — real widgets land in RUT-94. The button demos localized, polite toasts.
const DashboardPage = (): ReactElement => {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.dashboard.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.dashboard.intro)}</p>
      <Button onClick={() => toast(t(($) => $.dashboard.toastDemoMessage))}>{t(($) => $.dashboard.toastDemo)}</Button>
    </div>
  )
}

export const Route = createFileRoute("/")({ component: DashboardPage })
