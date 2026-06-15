import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router"
import type { ReactElement, ReactNode } from "react"
import { I18nextProvider } from "react-i18next"
import { type RenderResult, render } from "vitest-browser-react"
import { auth } from "~/features/auth/auth.ts"
import { routeTree } from "~/routeTree.gen.ts"
import { testI18n } from "~/test/i18n.ts"

/** Wraps a component in the app's provider stack with a fresh, non-caching QueryClient per call. */
export const renderWithProviders = async (ui: ReactElement): Promise<RenderResult> =>
  render(<Providers queryClient={freshQueryClient()}>{ui}</Providers>)

export interface RenderRouteResult {
  screen: RenderResult
  router: TestRouter
}

/**
 * Renders the real route tree at `path` over memory history. Assert location
 * via `router.state.location`, never window.location (vitest#7424).
 */
export const renderRoute = async (path: string): Promise<RenderRouteResult> => {
  const queryClient = freshQueryClient()
  const router = buildTestRouter(queryClient, path)
  const screen = await render(
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>,
  )
  return { screen, router }
}

const freshQueryClient = (): QueryClient => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })

const buildTestRouter = (queryClient: QueryClient, path: string) =>
  createRouter({ routeTree, context: { queryClient, auth }, history: createMemoryHistory({ initialEntries: [path] }) })

type TestRouter = ReturnType<typeof buildTestRouter>

const Providers = ({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }): ReactElement => (
  <QueryClientProvider client={queryClient}>
    <I18nextProvider i18n={testI18n}>{children}</I18nextProvider>
  </QueryClientProvider>
)
