---
id: RUT-87
title: Test Harness & Mock API
type: story
status: Implementation Adjustment
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: Test Harness & Mock API

## Definition

### User story
As a developer building or adopting template features
I want a complete test harness and an embedded mock API shared by dev, tests, and demo
So that every page can be developed and meaningfully tested against realistic data — including sad paths — without a real backend.

### Acceptance criteria
- Vitest 4 `projects` config: `unit` project (node env, `*.logic.test.ts` pure-logic tests) and `browser` project (browser mode via Playwright provider + vitest-browser-react for `*.test.tsx` component tests). Both run in one `pnpm test`.
- Playwright E2E scaffold (`e2e/`) with a passing smoke spec and `@axe-core/playwright` wired as a reusable a11y audit helper; Playwright browsers cached in CI.
- MSW v2 structure: `src/mocks/handlers/` (typed handlers), `browser.ts` (dev worker, enabled by `VITE_API_MOCK`), `server.ts` (node), `db.ts` (**@msw/data** `Collection`s seeded deterministically, defined directly from the shared **Effect Schema** entity definitions via `Schema.standardSchemaV1` so mock data, runtime validation, and TS types share one source — ADR 0001); server-side pagination/filter/sort endpoints and auth endpoints (login/refresh/register/reset/verify) exist with realistic envelopes whose request/response shapes are the same Effect Schemas the client decodes.
- Scenario switching (error 500, 401 token expiry, slow network, empty data) selectable per-test and in dev (query param or devtools toggle), demonstrated by at least one test each.
- Shared helpers: `renderWithProviders` (router memory history + fresh QueryClient `retry:false, gcTime:0` + real I18nextProvider), browser-mode MSW worker fixture (`test.extend`, auto reset), exemplar fixtures directory with happy-path AND validation-failing records (per .agents/tests.md).
- E2E runs with the MSW service worker disabled; route mocking via **`@msw/playwright`** (`createNetworkFixture` replaying the same handler tree through `page.route`) — documented in the harness README.
- CI runs unit, browser-component, and E2E suites as separate jobs; failure modes covered: a failing axe audit fails the build, an unhandled MSW request fails the test (`onUnhandledRequest: 'error'` in node, plus the spy-assert workaround for msw#943).
- Selector policy documented and enforced by example: role + accessible-name first, `data-testid` only for composite widgets without reliable accessible names.

### Notes / Open questions
- Single source of truth (ADR 0001): one Effect Schema per entity feeds the @msw/data `Collection`, the MSW handler request/response validation, AND the client types — no separate mock-shape definition to drift. The "validation-failing" exemplar fixtures are records that fail those schemas' decode (surfacing `ParseError`), which is what the client's error paths are tested against.
- `routeTree.gen.ts` must be generated before vitest runs in CI (it is committed, so fresh checkouts typecheck; the vite plugin regenerates it on dev/build).
- Lexical and dnd-kit interactions require real browser events — confirms browser-mode choice; no jsdom shims permitted anywhere.

### Decisions settled at /plan-story (2026-06-11)
- **Mock DB = `@msw/data` v1.x** (user-approved swap). `@mswjs/data` is dead (last release 2024-09; maintenance-mode mswjs/data#285) and officially superseded by `@msw/data` (same repo/maintainer, rewrite, active). It is Standard-Schema-native: `new Collection({ schema: Schema.standardSchemaV1(User) })` — strictly better ADR 0001 alignment than the old factory/primaryKey API.
- **E2E mocking = `@msw/playwright`** (user-approved): E2E targets a clean `vite preview` production build (no service worker in the bundle); `createNetworkFixture(handlers)` intercepts via `page.route` reusing `src/mocks/handlers`. Never mix SW-MSW and `page.route` in one run.
- **Charts: role/label assertions only** (user-approved) — no visual-regression/screenshot infra in this story; RUT-94 may revisit.
- **i18n boundary:** the AC's "real I18nextProvider" is satisfied by installing `i18next` + `react-i18next` now with a minimal **test instance** (`lng: "cimode"`, empty resources — i18next's echo-keys mode). The real typed bootstrap, language switcher, and namespaces are RUT-88's job; it replaces the test instance's init, not the provider wiring.

## Plan

> The toolchain this builds on landed in RUT-86 (commit `21fd384`): Vite 8 + TS 6 strict +
> Biome + the Effect runtime/schema chokepoints + minimal router rail + CircleCI. This story
> adds the three test layers (node unit, browser component, Playwright E2E), the MSW mock
> API driven by shared Effect Schemas, and the first feature schemas (`users`, `auth`).
> Versions below were verified 2026-06-11 (`.claude/cache/research.md` "Test harness stack").

### Architectural constraints — VERIFY BEFORE WRITING ANY TASK
(from `.agents/general.md`, `.agents/formatting.md`, `.agents/languages/typescript/*`, `.agents/frameworks/react/react.md`, `.agents/guidance/logging.md`)
- **Functional / pure** — handlers and pagination are pure compute over the db gather; `map/filter/flatMap`, no accumulator mutation. (`general.md:15-17`, `typescript.md:35-43`)
- **Gather → Compute → Persist** — handler shape: gather (query Collection) → compute (filter/sort/paginate pure fns) → persist (encode via Schema + `HttpResponse.json`). Pagination/filter/sort are standalone testable pure functions, not inlined in handlers. (`general.md:29-47`)
- **Errors as values** — schema decode failures inside handlers return 400-with-body responses, not throws; client-side typed errors stay `Schema.TaggedError`. (`formatting.md:17-58`)
- **No raw inline `useEffect`** — test helpers render providers; no effects needed anywhere in this story. (`react.md:42-48`)
- **TS conventions** — no semicolons, `.ts` extensions on relative imports, explicit return types, no enums (object-literal consts for scenario names), `~/*` alias. (`typescript.md:7-13,28-31`)
- **Tests** — `describe`/`it` with behavior-descriptive names; happy AND sad paths; exemplar fixtures of real-shaped data driving decode tests; sad-path assertions verify the error names the offending record/field. (`tests.md`, `typescript-testing.md:15-37`)
- **Logging** — seed/scenario switches in dev log via `console.log` well-formed JSON `{level,env,timestamp,service}`; decode-failure messages include the offending value. (`logging.md:5-24`)
- **NEVER stage** `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `NOW.md`.

### Files to read — READ THESE BEFORE IMPLEMENTING
- `src/lib/schema.ts` — Why: `makeEntityId` + `field()` chokepoint; entity schemas and the pagination envelope factory extend this module's patterns.
- `src/lib/runtime.ts` — Why: `runEffect` + `ApiError` the node unit test exercises end-to-end against `setupServer`.
- `src/config/env.ts` — Why: pattern for adding `VITE_API_MOCK` (`Schema.optionalWith` + documented in `.env.example`).
- `src/main.tsx` — Why: the async-bootstrap edit point (worker start must precede render, after env validation).
- `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `biome.json`, `.circleci/config.yml` — Why: every config this story extends.
- `.agents/frameworks/effect/schema.md` — Why: `Schema.standardSchemaV1`, decode APIs used in handlers/db.
- `.claude/cache/research.md` (§ "Test harness stack") — Why: all verified versions + gotchas referenced below.

### Files to create / change
- **Schemas:** `src/lib/schema.ts` (ADD `paginated()` envelope factory), `src/features/users/schema.ts` (UserId, User), `src/features/auth/schema.ts` (LoginRequest/Session/Refresh/Register/Reset/Verify shapes)
- **Mocks:** `src/mocks/db.ts`, `src/mocks/seed.ts`, `src/mocks/scenarios.ts`, `src/mocks/handlers/{users,auth,index}.ts`, `src/mocks/browser.ts`, `src/mocks/server.ts`, `public/mockServiceWorker.js` (generated by `msw init`), `src/mocks/exemplars/*.json`, `src/mocks/README.md`
- **Test infra:** `vitest.config.ts`, `src/test/setup.node.ts`, `src/test/fixtures.browser.ts`, `src/test/i18n.ts`, `src/test/render.tsx`, `src/test/README.md` (selector policy + harness docs)
- **E2E:** `playwright.config.ts`, `e2e/fixtures.ts`, `e2e/axe.ts`, `e2e/smoke.spec.ts`, `e2e/README.md` (UPDATE)
- **Tests:** `src/lib/pagination.logic.test.ts` (via new `src/lib/pagination.ts`), `src/features/users/schema.logic.test.ts`, `src/lib/runtime.logic.test.ts`, `src/mocks/scenarios.logic.test.ts`, `src/components/ui/button.test.tsx`, `src/routes/index.test.tsx`
- **Config updates:** `package.json` (deps + scripts), `src/config/env.ts` + `.env.example` (VITE_API_MOCK), `src/main.tsx` (async bootstrap), `tsconfig.node.json` (include vitest/playwright configs + e2e), `biome.json` (ignore `public/mockServiceWorker.js`), `.circleci/config.yml` (3 test jobs)

### Relevant documentation
- [Vitest browser mode](https://vitest.dev/guide/browser/) + [Vitest 4 blog](https://vitest.dev/blog/vitest-4) — Why: `@vitest/browser-playwright` + `playwright()` provider fn + `instances` array (v4 syntax; `browser.name` and string provider are gone).
- [vitest-browser-react](https://vitest.dev/api/browser/react) — Why: ASYNC `render`, retrying locators; replaces @testing-library/react in the browser project.
- [MSW Vitest browser-mode recipe](https://mswjs.io/docs/recipes/vitest-browser-mode/) — Why: the canonical `test.extend` worker fixture (`{ auto: true }`, no `worker.stop()`, no setupFiles init — vitest#6690).
- [MSW browser integration](https://mswjs.io/docs/integrations/browser/) + [setupWorker.start](https://mswjs.io/docs/api/setup-worker/start/) — Why: `msw init public/ --save`, async bootstrap, `onUnhandledRequest` custom fn bypassing Vite internals.
- [@msw/data](https://github.com/mswjs/data) — Why: `Collection` API, Standard Schema input, `createMany` seeding.
- [@msw/playwright](https://github.com/mswjs/playwright) — Why: `createNetworkFixture(handlers)` E2E fixture.
- [Playwright webServer](https://playwright.dev/docs/test-webserver) + [accessibility testing](https://playwright.dev/docs/accessibility-testing) — Why: prod-preview webServer config; AxeBuilder helper shape.
- [msw#943](https://github.com/mswjs/msw/discussions/943) — Why: `onUnhandledRequest: 'error'` doesn't fail Vitest tests alone; spy-assert workaround is required for the AC.

### Patterns to follow
- **One schema, three consumers** — `src/features/users/schema.ts` exports `User` (Effect Schema). `db.ts`: `new Collection({ schema: Schema.standardSchemaV1(User) })`. Handlers decode requests / encode responses with the same `User`. Client stories later import the same value.
- **Envelope factory** — `paginated = <A, I, R>(item: Schema.Schema<A, I, R>) => Schema.Struct({ items: Schema.Array(item), page: Schema.Number, pageSize: Schema.Number, total: Schema.Number })` in `src/lib/schema.ts` (the chokepoint module).
- **Handler = G-C-P** — gather: `usersCollection.findMany()`; compute: `applyFilter` → `applySort` → `paginate` (pure, in `src/lib/pagination.ts`); persist: `HttpResponse.json(Schema.encodeSync(paginated(User))(result))`.
- **Scenario registry** — `export const scenarios = { error: …, slow: …, empty: …, expiredToken: … } as const` keyed by name (no enums); dev selection reads `localStorage["msw:scenario"]` inside a passthrough prepend handler; tests use `server.use(...)`/`worker.use(...)` with `{ once: true }` for the 401-retry case specifically.
- **Node MSW lifecycle** — `beforeAll(server.listen({ onUnhandledRequest: spy }))`, `afterEach(assert spy not called; server.resetHandlers())`, `afterAll(server.close())` in `src/test/setup.node.ts` (unit project `setupFiles`).
- **Browser worker fixture** — `export const test = testBase.extend({ worker: [async ({}, use) => { await worker.start(...); await use(worker); worker.resetHandlers() }, { auto: true }] })` in `src/test/fixtures.browser.ts`; component tests import `test`/`expect` from here, never from bare `vitest`.
- **renderWithProviders** — `src/test/render.tsx`: fresh `QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })` per call + `I18nextProvider` (test instance from `src/test/i18n.ts`) around `vitest-browser-react`'s async `render`; a sibling `renderRoute(path)` builds a memory-history router over `routeTree.gen` with the same providers. Assert via `router.state.location`, never `window.location` (vitest#7424).
- **axe helpers** — browser mode: `axe.run(container)` from `axe-core` directly, assert `violations` empty (vitest-axe is dead). E2E: `AxeBuilder.withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).include('#root')`, attach violations JSON to the test report.
- **Selector policy** — `getByRole(name)` first; `data-testid` only for composite widgets lacking accessible names; documented with do/don't examples in `src/test/README.md`.

### Codebase irregularities to ignore
- **`typescript-testing.md` says `.spec.ts` colocated** — this repo's story/feature convention (t3code-derived, AC-fixed) is `*.logic.test.ts` (node) / `*.test.tsx` (browser) colocated, and `e2e/*.spec.ts` for Playwright. Story wins for `src/`; Playwright keeps `.spec.ts`.
- **`tests.md` "invoke ACTUAL APIs / avoid mocking"** — this template's entire architecture is MSW-as-the-backend (ADR 0007): the mock IS the real API here, and exemplar fixtures + the @msw/data store are exactly its fixture mechanism. Do not try to wire a real backend.
- **research.md rows older than 2026-06-11** mentioning `@mswjs/data`, `vitest-browser-react v2.2 with @vitest/browser`, or "ky" are superseded by the "Test harness stack" section and ADR 0002.
- **`@vitest/browser` as a direct dep in older examples** — Vitest 4 bundles it inside `@vitest/browser-playwright`; do not install it.

### Step-by-step tasks
Execute in order. Each is independently validatable.

#### ADD dependencies (pnpm)
- **IMPLEMENT**: devDeps — `vitest@^4.1.8`, `@vitest/browser-playwright@^4.1.8`, `vitest-browser-react@^2.2.0`, `@vitest/coverage-v8@^4.1.8`, `@playwright/test@^1.60.0`, `@axe-core/playwright@^4.11.2`, `axe-core@^4.11.0`, `@msw/playwright@^0.6.7`, `msw@^2.14.6`, `@msw/data@^1.1.6`, `@faker-js/faker@10.4.0` (exact — seed stability). deps — `i18next@^26`, `react-i18next@^17`.
- **GOTCHA**: faker pinned exact; NO `@vitest/browser`, NO `@mswjs/data`, NO `vitest-axe`.
- **VALIDATE**: `pnpm ls vitest @msw/data @msw/playwright @playwright/test`

#### ADD scripts + msw init (package.json, public/)
- **IMPLEMENT**: scripts — `test: vitest run`, `test:watch: vitest`, `test:unit: vitest run --project unit`, `test:component: vitest run --project browser`, `e2e: playwright test`, `e2e:ui: playwright test --ui`. Run `pnpm exec msw init public/ --save` (writes `public/mockServiceWorker.js` + package.json `msw.workerDirectory`).
- **VALIDATE**: `test -f public/mockServiceWorker.js && node -e "JSON.parse(require('fs').readFileSync('package.json','utf8'))"`

#### UPDATE src/config/env.ts + .env.example (VITE_API_MOCK)
- **IMPLEMENT**: add `VITE_API_MOCK: Schema.optionalWith(Schema.BooleanFromString, { default: () => import.meta.env.DEV })` — mock on by default in dev, off in prod builds unless explicitly `VITE_API_MOCK=true` (demo deploys). Document in `.env.example`.
- **VALIDATE**: `pnpm typecheck`

#### CREATE src/lib/pagination.ts + src/lib/schema.ts envelope
- **IMPLEMENT**: pure `applyFilter(items, q, keys)`, `applySort(items, field, dir)`, `paginate(items, page, pageSize)` returning `{ items, page, pageSize, total }`; ADD `paginated(itemSchema)` factory to `src/lib/schema.ts`.
- **PATTERN**: `src/lib/schema.ts` existing helpers (explicit return types, no semicolons).
- **VALIDATE**: `pnpm typecheck`

#### CREATE src/features/{users,auth}/schema.ts
- **IMPLEMENT**: `users`: `UserId = makeEntityId("UserId")`, `User = Schema.Struct({ id: UserId, name, email, role: Schema.Literal("admin","member"), createdAt: Schema.DateFromString })`. `auth`: `LoginRequest`, `Session` (accessToken/refreshToken/expiresIn/user), `RefreshRequest`, `RegisterRequest`, `PasswordResetRequest`, `VerifyEmailRequest` + matching response structs. All annotated via `field()` where titles help.
- **PATTERN**: `src/lib/schema.ts` chokepoint imports; spike-derived `Env` struct style in `src/config/env.ts:8-11`.
- **VALIDATE**: `pnpm typecheck`

#### CREATE src/mocks/db.ts + seed.ts + exemplars
- **IMPLEMENT**: `db.ts` — `usersCollection = new Collection({ schema: Schema.standardSchemaV1(User) })`. `seed.ts` — `faker.seed(42)`; `seedDb()` creating ~25 users (one known login user `admin@example.com`); idempotent reset helper for tests. `exemplars/` — `user.valid.json`, `users.page.valid.json`, `user.invalid-missing-email.json`, `session.valid.json`, `login.invalid-bad-payload.json` (real-shaped records; invalid ones fail Schema decode).
- **GOTCHA**: seed once per process in test setup, not per test; call order affects faker determinism.
- **VALIDATE**: `pnpm typecheck`

#### CREATE src/mocks/handlers/{users,auth,index}.ts + scenarios.ts
- **IMPLEMENT**: `users.ts` — `GET /api/users?page&pageSize&q&sort&dir` via gather(db)→compute(pagination.ts)→persist(encode `paginated(User)`); `GET /api/users/:id` (404 envelope when absent). `auth.ts` — `POST /api/auth/login` (valid creds → encoded `Session`; bad → 401 envelope), `/refresh` (rotates token; expired-scenario → 401), `/register`, `/password-reset`, `/verify` (decode request via Schema; invalid → 400 naming the field). `scenarios.ts` — scenario registry + a prepend passthrough handler reading `localStorage["msw:scenario"]` (browser only) supporting `error`/`slow` (`delay(2000)`)/`empty`; export per-test override helpers.
- **PATTERN**: G-C-P handler shape from *Patterns to follow*; errors-as-values (4xx/5xx responses, no throws).
- **GOTCHA**: request decode failures must produce readable 400 bodies including the offending value (logging.md style), not unhandled exceptions.
- **VALIDATE**: `pnpm typecheck && pnpm lint`

#### CREATE src/mocks/{browser,server}.ts + UPDATE src/main.tsx
- **IMPLEMENT**: `browser.ts` — `setupWorker(...handlers)`. `server.ts` — `setupServer(...handlers)`. `main.tsx` — async `enableMocking()` gated on `env.VITE_API_MOCK`, dynamic-importing `./mocks/browser.ts`, `await worker.start({ onUnhandledRequest })` with the custom fn bypassing `/@vite`, `/node_modules`, ws — then render.
- **GOTCHA**: env side-effect import stays first; render must wait for `worker.start()` (`enableMocking().then(render)`).
- **VALIDATE**: `pnpm build && pnpm dev` smoke (worker logs "[MSW] Mocking enabled" in console — manual check in L4).

#### CREATE vitest.config.ts + src/test/setup.node.ts + fixtures.browser.ts
- **IMPLEMENT**: `vitest.config.ts` — `defineConfig` with `test.projects`: `{ extends: true, test: { name: 'unit', environment: 'node', include: ['src/**/*.logic.test.ts'], setupFiles: ['src/test/setup.node.ts'] } }` and `{ extends: true, test: { name: 'browser', include: ['src/**/*.test.tsx'], browser: { enabled: true, provider: playwright(), instances: [{ browser: 'chromium' }] } } }`. `setup.node.ts` — server lifecycle with the msw#943 spy-assert. `fixtures.browser.ts` — the `{ auto: true }` worker fixture re-exporting `test`/`expect`.
- **GOTCHA**: `playwright()` imported from `@vitest/browser-playwright`; `extends: true` inherits the root vite config (router/react/tailwind plugins must transform TSX); headless auto-on under CI.
- **VALIDATE**: `pnpm exec vitest list 2>&1 | head -20` (both projects resolve)

#### CREATE src/test/i18n.ts + render.tsx + README.md
- **IMPLEMENT**: `i18n.ts` — `createInstance` + `initReactI18next`, `lng: "cimode"`, empty resources (RUT-88 swaps in the typed bootstrap). `render.tsx` — `renderWithProviders(ui)` and `renderRoute(path)` per *Patterns to follow*. `README.md` — harness map, selector policy (role-first table with examples), E2E-mocking boundary, scenario-switching usage.
- **VALIDATE**: `pnpm typecheck && pnpm lint`

#### CREATE node unit tests (4 files)
- **IMPLEMENT**: `src/lib/pagination.logic.test.ts` — filter/sort/paginate happy + edge (empty, page-out-of-range). `src/features/users/schema.logic.test.ts` — exemplar-driven: valid exemplars decode; invalid exemplar fails with `ParseError` whose formatted message names the missing field (assert message content). `src/lib/runtime.logic.test.ts` — `runEffect` against `setupServer`: 200 decodes; 500 surfaces bare `ApiError` (NOT FiberFailure — assert `instanceof ApiError`/`_tag`); unhandled-request spy demo. `src/mocks/scenarios.logic.test.ts` — 401-expiry: `server.use(expiredOnce)` `{ once: true }` then refresh-retry succeeds; empty scenario returns `total: 0`.
- **PATTERN**: `describe`/`it` behavior names; happy + sad per file (tests.md).
- **VALIDATE**: `pnpm test:unit`

#### CREATE browser component tests (2 files)
- **IMPLEMENT**: `src/components/ui/button.test.tsx` — renders variants via `getByRole("button", { name })`, keyboard activation, `axe.run(container)` zero violations. `src/routes/index.test.tsx` — `renderRoute("/")` shows `VITE_APP_NAME` heading via role; one `worker.use` override demo (e.g. slow scenario renders without crash); axe scan.
- **GOTCHA**: import `test` from `~/test/fixtures.browser.ts`; `render` is async; assert via locators (retrying), no manual waits.
- **VALIDATE**: `pnpm test:component`

#### CREATE playwright.config.ts + e2e fixtures + smoke spec
- **IMPLEMENT**: `playwright.config.ts` — `webServer: { command: CI ? 'pnpm build && pnpm preview --port 4173' : 'pnpm dev --port 4173', url, reuseExistingServer: !CI, timeout: 120_000 }`, `use: { baseURL, trace: 'on-first-retry' }`, chromium project. `e2e/fixtures.ts` — `createNetworkFixture(handlers)` from `@msw/playwright` (E2E build runs with mock worker OFF — default VITE_API_MOCK=false in prod). `e2e/axe.ts` — `expectNoA11yViolations(page)` helper (AxeBuilder, wcag2a/2aa/21a/21aa, `.include('#root')`, attach JSON). `e2e/smoke.spec.ts` — goto `/`, `toHaveTitle`, heading visible by role, `expectNoA11yViolations`.
- **GOTCHA**: do not enable the MSW worker for e2e (no mixing SW + page.route); `page.route` globs lost `?`/`[]` (1.52) — fixture handles patterns itself.
- **VALIDATE**: `pnpm exec playwright install chromium && pnpm e2e`

#### UPDATE tsconfig.node.json + biome.json
- **IMPLEMENT**: tsconfig.node.json `include` += `vitest.config.ts`, `playwright.config.ts`, `e2e/**/*.ts`. biome.json `files.includes` += `"!public/mockServiceWorker.js"`.
- **VALIDATE**: `pnpm typecheck && pnpm lint`

#### UPDATE .circleci/config.yml (3 test jobs)
- **IMPLEMENT**: jobs `test-unit` (cimg/node:24, `pnpm test:unit`), `test-component` and `e2e` (cimg/node:24 + `pnpm exec playwright install --with-deps chromium`, browsers cached at `~/.cache/ms-playwright` keyed on `@playwright/test` version from pnpm-lock checksum + restore; `store_artifacts` for `test-results/` and `playwright-report/` with `when: always`). Workflow: lint/typecheck/test-unit parallel → test-component + e2e → build requires all.
- **GOTCHA**: official Playwright docker image ships Node < 24 (our engines floor) — stay on cimg/node:24 + install. HTML report artifact is broken under CircleCI cross-origin hosting; traces are the artifact of record.
- **VALIDATE**: `pnpm dlx js-yaml .circleci/config.yml >/dev/null`

#### UPDATE e2e/README.md + src/mocks/README.md
- **IMPLEMENT**: e2e README — replace stub with the @msw/playwright approach, prod-preview target, axe helper usage, trace viewing. mocks README — structure map, scenario switching (dev localStorage toggle + per-test overrides), how to add an entity (schema → Collection → handler → exemplars).
- **VALIDATE**: `test -f src/mocks/README.md`

### Testing strategy
- **Unit (node)**: pure pagination logic; exemplar-driven schema decode (happy + validation-failing, asserting readable field-naming errors); `runEffect`/`ApiError` bridge against real MSW server; scenario overrides incl. the `{ once: true }` 401-retry.
- **Component (browser)**: real Chromium; role-first locators; axe zero-violations on every rendered surface; worker fixture isolation (auto reset between tests).
- **E2E**: prod-build smoke + full-page axe via shared helper; network via the same handler tree (no duplication).
- **Edge cases**: empty dataset envelope, out-of-range page, malformed request body (400 naming field), expired token refresh-then-retry, unhandled request fails the suite (spy assert), slow response doesn't hang tests (`delay` no-ops in node; `delay('infinite')` only with abort).

### Validation commands
- **L1 — style**: `pnpm lint`
- **L2 — typecheck**: `pnpm typecheck`
- **L3 — tests**: `pnpm test` (unit + browser projects) ; `pnpm e2e`
- **L4 — build/manual**: `pnpm build` ; `pnpm dev` → console shows `[MSW] Mocking enabled`, `localStorage.setItem("msw:scenario","error")` + reload demonstrates 500s; `git check-ignore .claude CLAUDE.md .agents AGENTS.md NOW.md`

### Verified versions (research 2026-06-11 — `.claude/cache/research.md` § Test harness stack)
`vitest@4.1.8` · `@vitest/browser-playwright@4.1.8` (provider = `playwright()` fn; no `@vitest/browser` direct dep; `instances` array) · `vitest-browser-react@2.2.0` (async render) · `@playwright/test@1.60.0` · `@axe-core/playwright@4.11.2` · `axe-core@4.11.x` · `msw@2.14.6` · `@msw/data@1.1.6` (Standard-Schema-native) · `@msw/playwright@0.6.7` · `@faker-js/faker@10.4.0` (pin exact) · `i18next@26` / `react-i18next@17`. Gotchas of record: msw#943 spy-assert; vitest#6690 (no worker init in setupFiles); vitest#7424 (never assert `window.location`); Playwright 1.52 route-glob change; vitest-axe dead.
