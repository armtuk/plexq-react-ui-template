import { setupWorker } from "msw/browser"
import { handlers } from "~/mocks/handlers/index.ts"
import { mockApiLog } from "~/mocks/log.ts"
import { activeScenario, scenarioHandlerFor, scenarioStorageKey } from "~/mocks/scenarios.ts"
import { seedDb } from "~/mocks/seed.ts"

/** Browser-side mock API: the dev worker (started by main.tsx when VITE_API_MOCK is on) and the component-test fixture. */
export const worker = setupWorker(...handlers)

/**
 * Custom strategy so Vite internals (/@vite, /node_modules, HMR ws) never
 * trigger unhandled-request noise — only misses under /api are reported.
 */
export const onUnhandledApiRequest = (request: Request, print: { warning: () => void; error: () => void }): void => {
  if (new URL(request.url).pathname.startsWith("/api")) print.warning()
}

export const startWorker = async (): Promise<void> => {
  await seedDb()
  applyDevScenario()
  await worker.start({ onUnhandledRequest: onUnhandledApiRequest })
}

const applyDevScenario = (): void => {
  const scenario = activeScenario()
  if (scenario === undefined) return
  worker.use(scenarioHandlerFor(scenario))
  mockApiLog(
    "info",
    `Scenario "${scenario}" active (from localStorage "${scenarioStorageKey}") — clear it and reload to restore normal responses`,
  )
}
