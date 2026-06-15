# src/test/ — the test harness

Three layers, one mock API (see `src/mocks/README.md`):

| Layer | Project / runner | Files | Network |
| :--- | :--- | :--- | :--- |
| Unit (`pnpm test:unit`) | vitest `unit`, node | `src/**/*.logic.test.ts` | `setupServer` (`src/mocks/server.ts`), lifecycle in `setup.node.ts` |
| Component (`pnpm test:component`) | vitest `browser`, real Chromium | `src/**/*.test.tsx` | MSW service worker via the `fixtures.browser.ts` fixture |
| E2E (`pnpm e2e`) | Playwright | `e2e/*.spec.ts` | `@msw/playwright` network fixture (see `e2e/README.md`) |

`pnpm test` runs both vitest projects. Config: `vitest.config.ts` (projects extend the
root vite config so TSX, the router plugin, and Tailwind all apply).

## Harness pieces

- **`render.tsx`** — `renderWithProviders(ui)` wraps a component in a fresh
  `QueryClient` (`retry: false, gcTime: 0`) + the real `I18nextProvider`.
  `renderRoute(path)` renders the real route tree over memory history and returns
  `{ screen, router }` — assert location via `router.state.location`, **never**
  `window.location` (vitest#7424). `render` is async — always `await`.
- **`i18n.ts`** — i18next test instance initialized synchronously with the REAL
  `en` + `fr` resources (all namespaces bundled), so tests assert the strings users
  read and the language-switch test can flip to `fr`. It shares the app's
  `syncDocumentLanguage` listener, so `<html lang>` behavior is the same code under
  test. Keys are typed (CustomTypeOptions is global — selector form only).
- **`fixtures.browser.ts`** — component tests import `test`/`expect` **from here,
  never from bare `vitest`**. The auto fixture reseeds the db and starts the MSW
  worker per test, and resets per-test overrides after (vitest#6690: no setupFiles
  init; never `worker.stop()`).
- **`setup.node.ts` + `msw-unhandled.ts`** — node MSW lifecycle. Unhandled /api
  requests are recorded and asserted empty after every test, because
  `onUnhandledRequest: 'error'` alone does not fail a vitest test (msw#943).
- **axe** — browser mode: `axe.run(screen.container)` from `axe-core` directly
  (vitest-axe is dead), assert `violations` empty. E2E: `e2e/axe.ts`.

## Sad paths and scenarios

Per-test overrides come from `src/mocks/scenarios.ts`:

```ts
server.use(serverErrorOnceOn("/api/users"))     // node tests
worker.use(expiredTokenOnceOn("/api/users"))    // component tests ({ once: true } so the retry succeeds)
network.use(...)                                 // e2e, same API
```

In dev, set `localStorage.setItem("msw:scenario", "error" | "slow" | "empty" | "expired-token")`
and reload (details in `src/mocks/README.md`).

## Selector policy

**Role + accessible name first.** `data-testid` only for composite widgets that have
no reliable accessible name. Tests assert what users (and assistive tech) perceive,
which is also what keeps axe audits honest.

| Do | Don't |
| :--- | :--- |
| `screen.getByRole("button", { name: "Save" })` | `screen.container.querySelector(".btn-primary")` |
| `screen.getByRole("heading", { name: "Users" })` | `screen.getByText("Users")` (matches anything) |
| `page.getByRole("textbox", { name: "Email" })` | `page.locator("#email")` |
| `getByTestId("flow-canvas")` for a diagram surface with no accessible name | `data-testid` on a labelled button "to be safe" |

If a component is hard to select by role, fix the component (add the label/role),
not the test. Icon-only buttons must carry `aria-label` — which also makes them
selectable by name.

## Conventions

- `*.logic.test.ts` (node) / `*.test.tsx` (browser), colocated with the unit under
  test; `e2e/*.spec.ts` for Playwright journeys.
- `describe`/`it` names describe behavior and expected outcome; every file covers
  happy AND sad paths.
- Exemplar-driven: decode tests run against real-shaped records in
  `src/mocks/exemplars/`, including records that fail validation — assertions name
  the offending field.
