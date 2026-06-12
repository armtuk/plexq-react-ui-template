import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { ErrorPage } from "~/components/errors/error-page.tsx"
import { NotFoundPage } from "~/components/errors/not-found-page.tsx"
import { Skeleton } from "~/components/ui/skeleton.tsx"
import { routeTree } from "./routeTree.gen.ts"

const PendingPage = (): ReactElement => {
  const { t } = useTranslation()
  return (
    <div aria-busy="true" className="space-y-4 p-8">
      <span className="sr-only">{t(($) => $.pending.loading)}</span>
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

export const queryClient = new QueryClient()

// defaultPreloadStaleTime: 0 is required so the Router never skips loaders — TanStack Query owns staleness.
// Pending tuning: loads under 150 ms never show the skeleton; a shown skeleton stays ≥300 ms (no flash either way).
export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0,
  defaultPendingComponent: PendingPage,
  defaultPendingMs: 150,
  defaultPendingMinMs: 300,
  defaultErrorComponent: ErrorPage,
  notFoundMode: "root",
  defaultNotFoundComponent: () => <NotFoundPage />,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
