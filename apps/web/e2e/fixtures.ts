import { defineNetworkFixture, type NetworkFixture } from "@msw/playwright"
import { test as testBase } from "@playwright/test"
import { handlers } from "../src/mocks/handlers/index.ts"
import { seedDb } from "../src/mocks/seed.ts"

interface Fixtures {
  network: NetworkFixture
}

/**
 * E2E specs import `test`/`expect` from here. The network fixture replays the
 * SAME handler tree as dev and the test suites through page.route — the page
 * itself runs with the MSW service worker off (see playwright.config.ts).
 * Use `network.use(...)` for per-test overrides, exactly like worker/server.
 */
export const test = testBase.extend<Fixtures>({
  network: [
    async ({ context }, use) => {
      await seedDb()
      const network = defineNetworkFixture({ context, handlers })
      await network.enable()
      await use(network)
      await network.disable()
    },
    { auto: true },
  ],
})

export { expect } from "@playwright/test"
