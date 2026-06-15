import { QueryCache, QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import type { ReactElement } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { ErrorPage } from "~/components/errors/error-page.tsx"
import { NotFoundPage } from "~/components/errors/not-found-page.tsx"
import { Skeleton } from "~/components/ui/skeleton.tsx"
import { auth } from "~/features/auth/auth.ts"
import { setSessionExpiredHandler } from "~/features/auth/service.ts"
import i18next from "~/i18n/index.ts"
import { ApiError } from "~/lib/runtime.ts"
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

// 401s stay silent here: the session-expired handler below owns that UX (no double toast).
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof ApiError && error.status !== 401) toast.error(error.message)
    },
  }),
})

// defaultPreloadStaleTime: 0 is required so the Router never skips loaders — TanStack Query owns staleness.
// Pending tuning: loads under 150 ms never show the skeleton; a shown skeleton stays ≥300 ms (no flash either way).
export const router = createRouter({
  routeTree,
  context: { queryClient, auth },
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

// Registered after the router exists so the auth service never imports router code (no cycle).
setSessionExpiredHandler(() => {
  toast.error(i18next.t(($) => $.errors.sessionExpired))
  void router.navigate({ to: "/login", search: { redirect: router.state.location.href } })
})
