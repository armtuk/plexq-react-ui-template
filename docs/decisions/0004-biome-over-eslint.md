# 4. Biome over ESLint + Prettier

- **Status:** Accepted — 2026-06-11
- **Deciders:** Alex Turner.
- **Scope:** linting and formatting toolchain.

## Context

The mainstream pairing is ESLint 9 (flat config) + typescript-eslint + Prettier, which buys
the largest plugin ecosystem (`jsx-a11y`, `@tanstack/eslint-plugin-query`,
`import/no-restricted-paths`). **Biome v2** offers lint + format in a single Rust binary:
one config file, no plugin resolution, type-aware rules without spawning tsc, ~97%
Prettier-compatible formatting, and an order-of-magnitude speed advantage.

## Decision

Use **Biome v2** as the only lint/format tool (`pnpm lint` = `biome check`,
`pnpm format` = `biome format --write`). House conventions are encoded in `biome.json`:
`semicolons: "asNeeded"`, 140-char line width, organize-imports as an assist action, and the
generated `src/routeTree.gen.ts` excluded. Lefthook runs `biome check --write` on staged
files pre-commit.

## Consequences

- **Positive:** single fast binary; zero config sprawl; format+lint+import-organizing in one
  pass; trivially cacheable in CI.
- **Negative (accepted):** loses `jsx-a11y` static checks and the TanStack Query lint rules.
  Accessibility is instead enforced where it is real — axe audits in Playwright/Vitest
  browser tests (test-harness story) — and Query misuse is covered by review + the
  template's loader/queryOptions patterns.
- **Revisit if:** Biome's plugin story matures or a hard requirement for a missing rule
  appears.

## Links

- [Biome](https://biomejs.dev/)
- Decision record: `.claude/cache/decisions.md` (user chose Biome over the ESLint recommendation)
