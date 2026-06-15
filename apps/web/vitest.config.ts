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
            // Node's fetch rejects relative URLs, so the api-effect modules need an absolute base here.
            env: { VITE_API_URL: "http://localhost/api" },
          },
        },
        {
          extends: true,
          test: {
            name: "browser",
            include: ["src/**/*.test.tsx"],
            // Desktop viewport: the default 414px width is below the sidebar's md breakpoint,
            // which would swap the sidebar for the (closed) mobile sheet in every test.
            browser: {
              enabled: true,
              provider: playwright(),
              viewport: { width: 1280, height: 800 },
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  }),
)
