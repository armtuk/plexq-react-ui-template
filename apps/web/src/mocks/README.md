# src/mocks/ — the embedded mock API

MSW v2 **is the backend** of this template (ADR 0007): the same handler tree serves
dev (`VITE_API_MOCK`, service worker), the vitest suites, and Playwright E2E
(`@msw/playwright` via page.route — worker off; never mix the two in one run).

## Structure

| File | Role |
| :--- | :--- |
| `handlers/users.ts`, `handlers/auth.ts` | Typed endpoint handlers (gather → compute → persist) |
| `handlers/respond.ts` | Error envelope (`{ status, message }`, mirrors `ApiError`) + request decode → readable 400 |
| `handlers/index.ts` | The composed handler tree |
| `db.ts` | `@msw/data` `Collection`s built from the shared Effect Schemas (ADR 0001) |
| `seed.ts` | Deterministic, idempotent seed (faker seed 42, ~25 users) + the known login |
| `scenarios.ts` | Sad-path scenarios (dev toggle + per-test override helpers) |
| `browser.ts` / `server.ts` | `setupWorker` / `setupServer` over the same tree |
| `exemplars/` | Real-shaped fixture records — valid AND validation-failing |

Handler paths are origin-agnostic (`*/api/…`) so they match in the browser worker,
node, and Playwright alike.

## One schema, three consumers (ADR 0001)

`src/features/<domain>/schema.ts` exports the Effect Schema entity. From that one
value: the db `Collection` (`Schema.standardSchemaV1`), the handlers' request
decode / response encode, and the client's types. There is no separate mock shape
to drift. The validation-failing exemplars are records whose decode fails — they
drive the client's error-path tests.

## Scenario switching

In dev (worker boot reads it — set, reload; clear, reload to restore):

```js
localStorage.setItem("msw:scenario", "error")        // every /api call → 500
localStorage.setItem("msw:scenario", "slow")         // +2s latency
localStorage.setItem("msw:scenario", "empty")        // users list → total: 0
localStorage.setItem("msw:scenario", "expired-token") // non-auth calls → 401 (refresh works)
```

The scenario is applied at boot via `worker.use(...)` rather than a static
catch-all prepend — a handler matching every /api request would mask MSW's
unhandled-request detection, which the suites assert.

In tests, use the per-test helpers (`serverErrorOnceOn`, `expiredTokenOnceOn`,
`emptyUsersPageOn`) with `server.use` / `worker.use` / `network.use`. The
401-retry flow specifically needs `{ once: true }` (already baked into the
helpers) so the retried request succeeds.

## Auth model

Two seeded credential pairs log in — `admin@example.com` (admin) and
`member@example.com` (member), both `Pa55word!` (`seed.ts` → `knownLogins`) — so
RBAC is demonstrable. Tokens are JWT-shaped but unsigned
(`header.payload.mock-signature`, codec in `src/features/auth/jwt.ts`); the claims
carry `sub`/`email`/`role`/`generation`/`exp`. `/api/auth/refresh` rotates by
incrementing the `generation` claim of the presented token, so rotation stays a
pure function with no token store. `/api/users*` requires a fresh bearer
(`requireAuth` in `handlers/respond.ts`) — 401s name the endpoint to use next.
Email verification accepts `mock-verify-token`.

## Adding an entity

1. **Schema** — `src/features/<domain>/schema.ts`: the Effect Schema struct
   (branded id via `makeEntityId`, annotations via `field`).
2. **Collection** — `db.ts`: `new Collection({ schema: Schema.standardSchemaV1(Entity) })`.
3. **Seed** — `seed.ts`: deterministic records inside `seedDb()` (faker calls stay
   in that module; call order affects determinism).
4. **Handlers** — `handlers/<domain>.ts`: gather from the collection, compute with
   the pure helpers in `src/lib/pagination.ts`, persist via
   `Schema.encodeSync(paginated(Entity))`. Decode request bodies with
   `decodeRequestBody` — failures become readable 400s naming the field, never throws.
   Register in `handlers/index.ts`.
5. **Exemplars** — `exemplars/<entity>.valid.json` + at least one
   `*.invalid-*.json` that fails decode, plus colocated `schema.logic.test.ts`
   asserting both.
