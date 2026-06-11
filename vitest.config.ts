import { playwright } from "@vitest/browser-playwright"
import { defineConfig, mergeConfig } from "vitest/config"
import viteConfig from "./vite.config.ts"

/**
 * Two projects, one `pnpm test`: `unit` (node, pure logic + MSW server tests)
 * and `browser` (real Chromium via Playwright provider, component tests).
 * Both extend the root vite config so the router/react/tailwind plugins apply.
 */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: "unit",
            environment: "node",
            include: ["src/**/*.logic.test.ts"],
            setupFiles: ["src/test/setup.node.ts"],
          },
        },
        {
          extends: true,
          test: {
            name: "browser",
            include: ["src/**/*.test.tsx"],
            browser: { enabled: true, provider: playwright(), instances: [{ browser: "chromium" }] },
          },
        },
      ],
    },
  }),
)
