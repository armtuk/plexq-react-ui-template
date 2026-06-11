# e2e/

Playwright end-to-end specs + axe accessibility audits (set up by the
test-harness-mock-api story — empty until then).

Boundary with component tests: Vitest browser mode owns component behavior; this directory
owns the thin journey layer — production-build boot (`vite preview`), the login journey,
drag-and-drop, and full-page axe audits. E2E runs with the MSW worker disabled
(`page.route` or real handlers), never against the dev-mode mock worker.
