# e2e/

Playwright end-to-end specs + full-page axe audits.

Boundary with component tests: Vitest browser mode owns component behavior; this
directory owns the thin journey layer — production-build boot, auth journeys,
drag-and-drop, and full-page a11y audits.

## How the network works here

E2E runs against a **clean build with the MSW service worker off**
(`playwright.config.ts` sets `VITE_API_MOCK=false` on the web server; CI builds and
serves `vite preview`, local runs use the dev server). The network is mocked from
the *test process* instead: `fixtures.ts` uses `@msw/playwright`'s
`defineNetworkFixture({ context, handlers })`, which replays **the same handler
tree** as dev and the vitest suites (`src/mocks/handlers`) through `page.route`.

Never mix the service worker and `page.route` in one run. Note Playwright ≥1.52
dropped `?`/`[]` glob wildcards in `page.route` patterns — irrelevant here, since
MSW does the matching inside the fixture.

- Specs import `test`/`expect` from `./fixtures.ts` (the network fixture is
  `auto`, and the db is reseeded deterministically per test).
- Per-test overrides work exactly like `server.use`/`worker.use`:
  `network.use(serverErrorOnceOn("/api/users"))`.

## A11y audits

`axe.ts` exports `expectNoA11yViolations(page, testInfo)` — AxeBuilder with
WCAG 2.0/2.1 A+AA tags, scoped to `#root`, violations attached to the report as
JSON before the assertion fails the test. Call it once per page state a spec
reaches.

## Running and debugging

```sh
pnpm e2e          # headless run (starts the web server itself)
pnpm e2e:ui       # Playwright UI mode
pnpm exec playwright show-trace test-results/<test>/trace.zip
```

Traces are recorded `on-first-retry`. In CI, traces under `test-results/` are the
artifact of record — the HTML report does not render under CircleCI's cross-origin
artifact hosting; download and view it locally instead.
