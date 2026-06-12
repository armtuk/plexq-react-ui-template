import "./styles.css"
import { QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "@tanstack/react-router"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
// Env import stays first: validation must fail the boot before any render.
import { env } from "~/config/env.ts"
import { i18nReady } from "~/i18n/index.ts"
import { queryClient, router } from "~/router.tsx"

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

// i18n must resolve before the first render too — pre-init means no Suspense flicker.
void Promise.all([i18nReady, enableMocking()]).then(renderApp)
