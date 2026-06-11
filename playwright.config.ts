import { defineConfig, devices } from "@playwright/test"

const isCI = process.env.CI !== undefined
const baseURL = "http://localhost:4173"

/**
 * E2E targets a clean build with the MSW service worker OFF (VITE_API_MOCK=false):
 * the network is mocked from the test process via @msw/playwright (e2e/fixtures.ts).
 * Never mix the service worker and page.route in one run.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: isCI ? "pnpm build && pnpm preview --port 4173 --strictPort" : "pnpm dev --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
    env: { VITE_API_MOCK: "false" },
  },
})
