import swc from "unplugin-swc"
import { defineConfig } from "vitest/config"

/**
 * Vitest's default esbuild transform does NOT emit `emitDecoratorMetadata`, so NestJS
 * constructor injection (which reads `design:paramtypes`) breaks under it. The SWC
 * plugin transpiles with legacy decorators + metadata, matching what `nest build` (tsc)
 * produces — so DI resolves identically in tests and in production.
 */
export default defineConfig({
  // SWC fully owns transformation here; disable Vitest 4's default Oxc transform so it
  // can't strip the decorator metadata SWC just emitted.
  oxc: false,
  plugins: [
    swc.vite({
      jsc: {
        parser: { syntax: "typescript", decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
        target: "es2022",
      },
      module: { type: "es6" },
    }),
  ],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
})
