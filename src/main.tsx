import "./styles.css"
// Imported for its side effect: env validation must fail the boot before any render.
import "~/config/env.ts"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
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

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
