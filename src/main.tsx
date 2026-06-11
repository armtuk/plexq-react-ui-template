import "./styles.css"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
// Env import stays first: validation must fail the boot before any render.
import { env } from "~/config/env.ts"
import { routeTree } from "./routeTree.gen.ts"

const queryClient = new QueryClient()

// defaultPreloadStaleTime: 0 is required so the Router never skips loaders — TanStack Query owns staleness.
const router = createRouter({ routeTree, context: { queryClient }, defaultPreload: "intent", defaultPreloadStaleTime: 0 })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById("root")
if (rootElement === null) {
  throw new Error('Mount point "#root" was not found in index.html — the app cannot render')
}

// The mock worker must be active before anything renders, or first loads race past it.
const enableMocking = async (): Promise<void> => {
  if (!env.VITE_API_MOCK) return
  const { startWorker } = await import("./mocks/browser.ts")
  await startWorker()
}

const renderApp = (): void => {
  createRoot(rootElement).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
}

void enableMocking().then(renderApp)
