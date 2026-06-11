import { test as testBase } from "vitest"
import { onUnhandledApiRequest, worker } from "~/mocks/browser.ts"
import { seedDb } from "~/mocks/seed.ts"

interface WorkerFixtures {
  worker: typeof worker
}

/**
 * Component tests import `test`/`expect` from here, never from bare vitest.
 * The auto fixture reseeds the db and starts the MSW worker before every test
 * and resets per-test overrides after — the canonical browser-mode recipe
 * (vitest#6690: no setupFiles init; never call worker.stop()).
 */
export const test = testBase.extend<WorkerFixtures>({
  worker: [
    // biome-ignore lint/correctness/noEmptyPattern: vitest fixtures require a destructuring pattern; this one has no dependencies
    async ({}, use) => {
      await seedDb()
      await worker.start({ onUnhandledRequest: onUnhandledApiRequest, quiet: true })
      await use(worker)
      worker.resetHandlers()
    },
    { auto: true },
  ],
})

export { expect } from "vitest"
