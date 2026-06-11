import type { QueryClient } from "@tanstack/react-query"
import { createRootRouteWithContext, type ErrorComponentProps, Outlet } from "@tanstack/react-router"
import type { ReactElement } from "react"

interface RouterContext {
  queryClient: QueryClient
}

const RootComponent = (): ReactElement => <Outlet />

// Stub only — the styled, localized error surface lands in app-shell-i18n (RUT-88).
const RootErrorComponent = ({ error }: ErrorComponentProps): ReactElement => (
  <main role="alert" className="mx-auto max-w-xl p-8">
    <h1 className="text-xl font-semibold">Something went wrong</h1>
    <pre className="mt-4 whitespace-pre-wrap text-sm">{error.message}</pre>
  </main>
)

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  errorComponent: RootErrorComponent,
})
