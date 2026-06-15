import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "~/components/ui/button.tsx"
import { usersQueryOptions } from "~/features/users/api.ts"

// Dashboard stub — real widgets land in RUT-94. The count card proves the full
// authed chain: loader ensureQueryData → queryFn → runEffect → bearer → MSW.
const DashboardPage = (): ReactElement => {
  const { t } = useTranslation()
  const { data } = useSuspenseQuery(usersQueryOptions)
  return (
    <div className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">{t(($) => $.dashboard.title)}</h1>
      <p className="text-sm text-muted-foreground">{t(($) => $.dashboard.intro)}</p>
      <p className="rounded-md border p-4 text-sm">{t(($) => $.dashboard.userCount, { count: data.total })}</p>
      <Button onClick={() => toast(t(($) => $.dashboard.toastDemoMessage))}>{t(($) => $.dashboard.toastDemo)}</Button>
    </div>
  )
}

export const Route = createFileRoute("/_authenticated/")({
  loader: async ({ context }) => context.queryClient.ensureQueryData(usersQueryOptions),
  component: DashboardPage,
})
