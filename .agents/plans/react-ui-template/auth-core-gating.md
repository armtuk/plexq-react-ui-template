---
id: RUT-89
title: Auth Core & Route Gating
type: story
status: Implementation Adjustment
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-12
---

# Story: Auth Core & Route Gating

## Definition

### User story
As a user (and as a developer adopting the template's auth pattern)
I want protected pages gated on a verified JWT and my roles before anything loads or renders
So that protected content never flashes, data is never fetched unauthorized, and the auth→data→render order is structurally guaranteed.

### Acceptance criteria
- `AuthAdapter` interface (session, getToken, login, logout, refresh, roles) with a mock-JWT implementation: deterministic users with distinct role sets, signed/expiring mock tokens via MSW auth endpoints, demo role-switching; access token held in memory only (never localStorage).
- Router wiring: auth injected via router context; pathless `_authenticated` layout whose `beforeLoad` validates the JWT (exp check; refresh attempt if expired) and throws `redirect({ to: '/login', search: { redirect } })` — child loaders provably never run on auth failure; `isRedirect` re-thrown in any try/catch.
- RBAC: nested pathless layout (e.g. `_admin`) checks role claims from context and throws to the 403 page; at least one admin-only route demonstrates it; nav hides entries the user's roles can't reach (defense in depth: hidden nav + route guard).
- Login page: TanStack Form + **Effect Schema** (validator via `Schema.standardSchemaV1`; `optionalWith` not `optional` — TanStack/form#1735; per ADR 0001), accessible field errors (aria-invalid/aria-describedby via Base UI Field), loading state on submit, failure shows localized credential error (MSW sad path), success replays `returnTo` via `router.history.push`.
- HTTP via Effect `HttpClient` (`@effect/platform` FetchHttpClient from the app `ManagedRuntime` in `src/lib/runtime.ts`, ADR 0002): an `AuthService` layer attaches the bearer token and performs single-flight 401 refresh (`Semaphore` gates refresh; concurrent 401s coalesce to one refresh — proven in the spike) then retries; refresh failure → session cleared, redirect to login with session-expired toast. Requests run inside `queryFn` via the `runEffect` helper (`Cause.squash` so `onError` gets the bare error); a normalized typed `ApiError` (`Schema.TaggedError`, decoded from the error body) is consumed by Query `queryCache.onError`.
- Hover-preload (`defaultPreload: 'intent'`) performs no network auth checks (in-memory validation only).
- Failure modes: token expiring mid-session on a background refetch triggers refresh transparently (MSW scenario); refresh failure logs out without losing the current URL (returnTo round-trip); double-login redirect loops impossible (login route outside the auth layout, already-authenticated visits to /login bounce home).
- Tests: browser-mode tests for login form behavior (happy + sad), guard redirect (memory router), RBAC denial; E2E: full login→protected page→logout journey, expired-token journey; axe on login.

### Notes / Open questions
- Clerk / generic-OIDC adapter implementations are documented as integration guides (ADR + docs page), not shipped code — confirm at /plan-story.
- Mock refresh token: httpOnly-cookie semantics can only be approximated by MSW — document the production difference prominently.
- Session-expiry idle UX (warning toast/modal before expiry) — included here or deferred; decide at /plan-story.

### Decisions settled at /plan-story (2026-06-12)
- **Adapters = docs only** (user-decided): only the mock-JWT `AuthAdapter` ships in code; Clerk/generic-OIDC are written integration guides (ADR 0008 + `docs/auth-adapters.md`).
- **Idle expiry-warning UX deferred** (user-decided): this story ships transparent refresh + session-expired toast on refresh failure only; the proactive warning moves to auth-flows-account.
- **Tokens become JWT-shaped** (AC-mandated): handlers mint `base64url(header).base64url(payload).mock-signature` with claims `{ sub, email, role, generation, exp }`; rotation stays a pure function of the presented token (generation claim). `expiresIn` stays in `Session`.
- **Second deterministic login**: seed gains a known member credential (`member@example.com`) alongside the admin so RBAC denial is demonstrable; register stays member-role.
- **Session state = dedicated non-persisted Zustand store** (`src/features/auth/store.ts`); the `session: null` placeholder in prefs is removed. Access token lives only in this in-memory store.
- **AuthService = module-level Effect functions + Semaphore, not a Context.Tag layer**: `withPermits(1)` + re-check-token-inside gives true single-flight (one network refresh; waiters see the rotated token and skip). A Context.Tag/Layer adds DI ceremony the SPA doesn't need (cache: "ManagedRuntime/Layer DI at scale" flagged Electron/monorepo-only). ADR 0008 records this as a refinement of ADR 0002's wording.
- **`/api/users*` now requires a bearer**: gives the queryFn→runEffect→authedRequest chain a real consumer (dashboard user-count card via loader `ensureQueryData`) and gives expired-token journeys a target.
- **returnTo replay via `navigate({ to: search.redirect || "/" })`** (current official example), not `router.history.push` — navigate runs the target's beforeLoad and handles nested redirects. The stub's AC line naming `history.push` is superseded by this research finding.

## Plan

> Builds on RUT-87's wire contract (auth schemas, five MSW auth endpoints, `runEffect`/`ApiError`)
> and RUT-88's shell (sidebar/nav, error surfaces, sonner, i18n). Versions verified 2026-06-12:
> `@tanstack/react-form@1.33.0` (v1 is current major), `effect@3.21.3` + `@effect/platform@0.96.1`
> (symbols verified against installed dts). Three research reports (codebase, Effect, TanStack)
> are distilled below — the execution agent needs nothing outside this file plus listed reads.

### Architectural constraints — VERIFY BEFORE WRITING ANY TASK
(from `.agents/general.md`, `react.md`, `typescript/*.md`, `formatting.md`)
- **Gather/Compute/Persist**: JWT codec, nav filtering, and expiry checks are pure compute (exported, unit-tested); HttpClient effects gather; store writes persist. Handlers stay gather→compute→encode.
- **No raw inline `useEffect`** — login submit/logout/language of work all live in event handlers; auth store subscription via Zustand hooks; no effect anywhere in this story.
- **Result types, not exceptions, for expected failures** — `decodeMockJwt` returns `MockJwtClaims | undefined` (tampered/expired tokens are normal operation); MSW handlers keep the `DecodeRequestResult` discriminated union (`respond.ts:13-23`). Effects use typed error channels (`ApiError`), never thrown strings.
- **Branch selection via Record, no enums** — roles are `Schema.Literal("admin","member")` (exists); any per-role display uses `Record<UserRole, …>`.
- **TS conventions** — no semicolons, `.ts`/`.tsx` on relative imports, explicit return types, `~/*` alias, no `private`.
- **Primitives string-agnostic / chrome owns keys** — login form chrome calls `useTranslation()`; `ui/field.tsx` stays untouched. All new strings (incl. aria) through typed selector `t($ => $.…)` — string keys DO NOT COMPILE (`enableSelector:"optimize"`).
- **Slot composition** — login form fields composed at the page; no prop-bag form wrapper.
- **Feature isolation** (`src/features/README.md`) — auth code under `src/features/auth/{components,…}`; cross-feature imports forbidden; router/shell consume via the `auth` context object.
- **Tests behavior-first, role-first selectors**, happy + sad paths, `*.logic.test.ts` node / `*.test.tsx` browser; component tests import from `~/test/fixtures.browser.ts`.
- **NEVER stage** `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `NOW.md`.

### Files to read — READ THESE BEFORE IMPLEMENTING
- `src/features/auth/schema.ts` — the full wire contract already exists (LoginRequest, Session, RefreshRequest…); extend, don't recreate.
- `src/mocks/handlers/auth.ts` + `src/mocks/seed.ts` (`knownLogin`, seeded `user-admin`) — handlers to upgrade to JWT minting; `sessionTtlSeconds=900`, `refreshGeneration` regex to replace with claims parsing.
- `src/mocks/handlers/respond.ts` — `DecodeRequestResult` + `errorResponse(status,message)`; the new `requireAuth` helper mirrors this result style.
- `src/lib/runtime.ts` + `src/lib/runtime.logic.test.ts` — `appRuntime`/`runEffect`/`ApiError` and the effect-shape/test pattern to mirror for `authedRequest`.
- `src/mocks/scenarios.ts` (+ test) — `expiredTokenOnceOn` (401-once) is the single-flight test lever; `scenarios.logic.test.ts:19` shows the refresh-rotation test pattern (its token-format expectations will change).
- `src/routes/__root.tsx` (RouterContext), `src/router.tsx` (createRouter options), `src/test/render.tsx` (buildTestRouter — needs auth context too).
- `src/components/shell/nav.ts` + `app-sidebar.tsx` + `header.tsx` — nav data model to extend with `requiredRole`; header gets the user menu.
- `src/components/ui/field.tsx` + `src/components/ui/README.md` — Base UI Field slots for the login form (`FieldError` accepts `{message?}[]` — TanStack Form standard-schema errors pass straight through).
- `src/i18n/README.md` — selector-only typed keys + add-a-key recipe.
- `docs/decisions/0002-effect-httpclient-over-ky.md` — the ADR this story implements (0008 refines its AuthService wording).

### Files to create / change
- **Auth feature:** `src/features/auth/jwt.ts` (+ `jwt.logic.test.ts`), `store.ts` (+ `store.logic.test.ts`), `adapter.ts` (interface + `AuthContext` type), `api.ts` (login/refresh effects), `mock-jwt-adapter.ts`, `service.ts` (+ `service.logic.test.ts` — single-flight), `auth.ts` (router-facing singleton), `components/login-form.tsx` (+ `login-form.test.tsx`)
- **Users feature:** `src/features/users/api.ts` (fetchUsersPage effect + `usersQueryOptions`)
- **Routes:** `src/routes/login.tsx`, `_authenticated.tsx`, `_authenticated/index.tsx` (dashboard moves here + user-count card), `_authenticated/_admin.tsx`, `_authenticated/_admin/admin.tsx`; DELETE `src/routes/index.tsx`
- **Mocks:** UPDATE `handlers/auth.ts` (JWT mint, member login, claims rotation), `seed.ts` (`knownLogins` admin+member, deterministic `user-member`), `handlers/users.ts` + `handlers/respond.ts` (bearer guard), `scenarios.logic.test.ts`, `src/mocks/README.md`
- **Shell/router:** UPDATE `__root.tsx`, `router.tsx` (auth context + `QueryCache.onError` toast + session-expired redirect handler), `nav.ts`, `app-sidebar.tsx`, `header.tsx` (user menu + logout)
- **Harness/tests:** UPDATE `src/test/render.tsx` (auth in test router context) + new `src/test/auth.ts` (`loginAs(role)` seeding the store with a minted token), `src/routes/index.test.tsx` → `src/routes/dashboard.test.tsx`-equivalent updates, `src/routes/auth-gating.test.tsx` (guard + RBAC), `e2e/auth.spec.ts`, UPDATE `e2e/smoke.spec.ts` (dashboard now gated)
- **Store cleanup:** UPDATE `src/stores/prefs.ts` (remove `session: null` placeholder) + its test
- **i18n:** UPDATE `en,fr/common.json` (`login.*`, `account.*`, `admin.*`, `nav.admin`, `errors.sessionExpired`, `dashboard.userCount`)
- **Docs:** `docs/decisions/0008-mock-first-auth-adapter.md`, `docs/auth-adapters.md` (Clerk/OIDC integration guides + the httpOnly-cookie production difference), `src/features/auth/README.md`
- **Deps:** `pnpm add @tanstack/react-form@^1.33.0`

### Relevant documentation
- [Authenticated routes guide](https://tanstack.com/router/latest/docs/framework/react/guide/authenticated-routes) — Why: canonical `_auth` beforeLoad + `throw redirect({ to:'/login', search:{ redirect: location.href } })`; `isRedirect` re-throw rule.
- [Router context guide](https://tanstack.com/router/latest/docs/framework/react/guide/router-context) — Why: `createRootRouteWithContext`, context merging from beforeLoad returns; only createRouter-provided fields go in the generic.
- [RBAC how-to](https://tanstack.com/router/latest/docs/framework/react/how-to/setup-rbac) — Why: layout gate redirects to a public forbidden route (ours: `/forbidden`); errorComponent only for fine-grained checks.
- [Search validation how-to](https://tanstack.com/router/latest/docs/framework/react/how-to/validate-search-params) — Why: `validateSearch` accepts Standard Schema directly; make `redirect` total (default `""`) for exactOptionalPropertyTypes.
- [TanStack Form validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation) — Why: standard-schema errors are `{message}` objects (NOT strings); `validators:{ onSubmit }` API.
- [shadcn TanStack Form guide](https://ui.shadcn.com/docs/forms/tanstack-form) + [Base Field](https://ui.shadcn.com/docs/components/base/field) — Why: `Field`/`FieldLabel`/`FieldError` slots; `FieldError errors` accepts `{message?}[]`; `aria-invalid` on input + `data-invalid` on Field.
- [Effect Semaphore](https://effect.website/docs/concurrency/semaphore/) — Why: `Effect.makeSemaphore(1)` + `.withPermits(1)`; single-flight needs the re-check inside the permit.
- Effect `@effect/platform` HTTP (verified against installed 0.96.1 dts): `HttpClientRequest.get/post/bearerToken/schemaBodyJson(S)(v)` (double-curried), `HttpClientResponse.schemaBodyJson`, `HttpClient.filterStatusOk` raises `ResponseError` with `.response.status`, `instanceof` works after `Cause.squash`.
- [TanStack/form#1735](https://github.com/TanStack/form/issues/1735) — Why: closed-unfixed; avoid `Schema.optional` in form schemas — required `Schema.String` + `""` defaults.

### Patterns to follow
- **Mock JWT codec (`jwt.ts`)** — `MockJwtClaims = Schema.Struct({ sub: Schema.String, email: Schema.String, role: UserRole, generation: Schema.Number, exp: Schema.Number })`; `encodeMockJwt(claims): string` = `${b64url(headerJson)}.${b64url(claimsJson)}.mock-signature`; `decodeMockJwt(token): MockJwtClaims | undefined` (split, b64url-decode, `Schema.decodeUnknownOption`); `isTokenFresh(claims, nowMs): boolean` (`exp * 1000 > nowMs`). btoa/atob exist in browser + Node 24; claims are ASCII-safe JSON.
- **Handlers (`auth.ts`)** — keep gather→compute→encode; `sessionFor(user, generation)` mints both tokens via `encodeMockJwt` (access exp = now+900s, refresh exp = now+7d); refresh handler: `decodeMockJwt(refreshToken)` → fresh? → look up user by claims.email → `sessionFor(user, generation+1)`. Login accepts `knownLogins.admin` or `knownLogins.member` (exact email+password match; keep the readable 401 message convention).
- **Bearer guard (`respond.ts`)** — `requireAuth(request): { status:"success"; claims } | { status:"failure"; response }` (mirror `DecodeRequestResult`); reads `Authorization: Bearer …`, decodes, checks freshness; users handlers call it first and return `.response` on failure.
- **Session store (`store.ts`)** — `create<AuthStore>()((set) => …)` NO persist: `{ session: Session | null, setSession, clearSession }` + pure exported `rolesOf(session): UserRole[]`. Token never touches storage (OWASP: memory only).
- **Single-flight (`service.ts`)** — module scope: `const refreshSemaphore = Effect.runSync(Effect.makeSemaphore(1))`. `refreshIfStale(staleToken)` = `withPermits(1)(gen: if store token !== staleToken → return (another fiber already refreshed); else POST refresh via api.ts; success → setSession; failure → clearSession + notify sessionExpired + fail ApiError)`. `authedRequest(request)` = attach `HttpClientRequest.bearerToken(current)`, execute via `filterStatusOk` client; catch `ResponseError` status 401 → `refreshIfStale(usedToken)` → retry ONCE with the new token; non-401 → decode body `{status,message}` into `ApiError` (fallback to status text). Export `getJson = (req, schema) => authedRequest(req).pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)), Effect.scoped)`.
- **Session-expired hook** — `service.ts` exports `setSessionExpiredHandler(fn)`; `router.tsx` registers `() => { toast(t…); router.navigate({ to: "/login", search: { redirect: currentHref } }) }` after creating the router (breaks the import cycle service↛router).
- **Auth context object (`auth.ts`)** — ONE stable object passed at `createRouter({ context })` (no RouterProvider re-render wiring, avoids the official example's `sleep(1)` hack): `{ isAuthenticated(), hasRole(role), ensureSession(): Promise<boolean> (fresh→true sync; expired→await runEffect(refreshIfStale); none→false), login(creds), logout() }` — login/logout write the store then `await router.invalidate()` at the CALL SITE (login page / header), not inside auth.ts.
- **Guard (`_authenticated.tsx`)** — `beforeLoad: async ({ context, location }) => { if (!(await context.auth.ensureSession())) throw redirect({ to: "/login", search: { redirect: location.href } }) }`; component renders `<Outlet/>` only. Valid-token hover preload = pure in-memory (`ensureSession` returns sync-true); network touched only when exp passed (AC-sanctioned).
- **RBAC (`_admin.tsx`)** — `beforeLoad: ({ context, location }) => { if (!context.auth.hasRole("admin")) throw redirect({ to: "/forbidden" }) }` (public `/forbidden` from RUT-88).
- **Login route** — `validateSearch: Schema.standardSchemaV1(Schema.Struct({ redirect: Schema.optionalWith(Schema.String, { default: () => "" }) }))`; own `beforeLoad` bounces authed users to `search.redirect || "/"`. Submit: `await auth.login(value)` → `await router.invalidate()` → `navigate({ to: search.redirect || "/" })`; invalid credentials → `useState` banner (NOT setErrorMap — onServer errors auto-clear, form#1735 discussion).
- **Login form** — `useForm({ defaultValues: { email:"", password:"" }, validators: { onSubmit: Schema.standardSchemaV1(LoginForm) } })` where `LoginForm` uses `Schema.String.pipe(Schema.nonEmptyString({ message: … }))` — no `Schema.optional` (form#1735). Field render-prop + ui/field.tsx slots; errors `field.state.meta.errors` → `FieldError` directly; `aria-invalid` on input; pending via `form.Subscribe selector={s => [s.canSubmit, s.isSubmitting]}`.
- **Dashboard count card** — `usersQueryOptions = queryOptions({ queryKey: ["users", { page:1 }], queryFn: () => runEffect(getJson(…)) })`; route `loader: ({ context }) => context.queryClient.ensureQueryData(usersQueryOptions)`; component `useSuspenseQuery` → localized `t($ => $.dashboard.userCount, { count: total })`.
- **Nav RBAC** — `NavLink/NavSubItem` gain optional `requiredRole?: UserRole`; pure `visibleNavEntries(entries, roles)` filters (sections hide when all children hidden); AppSidebar reads roles from the auth store hook. Admin entry: top-level link `/admin`, `requiredRole: "admin"`.
- **Header user menu** — when session: DropdownMenu (trigger = user name, localized aria-label) with menuitem logout (`closeOnClick`); logout → `auth.logout()` → `router.invalidate()` → `navigate({ to: "/login" })`. Unauthenticated chrome (about/privacy): no menu.
- **Test login helper (`src/test/auth.ts`)** — `loginAs(role)`: build Session with `encodeMockJwt` (fresh exp) + matching seeded user, `authStore.setState`; `logoutTestSession()` clears. Browser tests call it before `renderRoute("/")`.

### Codebase irregularities to ignore
- **`scenarios.logic.test.ts` asserts `mock-refresh-2` literal tokens** — that format dies with JWT minting; update the assertions to decode generation from claims instead (the test's flow stays the canonical refresh-rotation proof).
- **`src/stores/prefs.ts` `session: null`** — was a placeholder for THIS story; remove it (real session = `features/auth/store.ts`), don't extend it.
- **Official TanStack example's `context: { auth: undefined! }` + RouterProvider context prop + `sleep(1)`** — do NOT copy; our stable auth-object-reading-the-store pattern avoids the race outright.
- **`src/mocks/README.md` documents opaque `mock-access-<n>` tokens** — stale after this story; update it.
- **research.md cache says "Return-to: `router.history.push`"** — superseded (see Decisions); use `navigate`.

### Step-by-step tasks

#### ADD @tanstack/react-form
- **IMPLEMENT**: `pnpm add @tanstack/react-form@^1.33.0`
- **VALIDATE**: `pnpm typecheck`

#### CREATE src/features/auth/jwt.ts + jwt.logic.test.ts
- **IMPLEMENT**: per Patterns; also export `accessTokenTtlSeconds = 900`, `refreshTokenTtlSeconds = 604800`.
- **VALIDATE**: `pnpm test:unit` (roundtrip, tampered token → undefined, expired → not fresh, bad base64 → undefined)

#### UPDATE src/mocks/seed.ts + handlers/auth.ts + handlers/respond.ts + handlers/users.ts (mock API JWT upgrade)
- **IMPLEMENT**: `knownLogins = { admin: {…existing}, member: { email: "member@example.com", password: "Pa55word!" } }` (keep `knownLogin` re-export for compat or update consumers); seed creates deterministic `user-member` (role member) before faker users; auth handlers mint JWTs via jwt.ts; `requireAuth` in respond.ts; users handlers gated.
- **GOTCHA**: faker count stays 25 total users (adjust loop) so existing pagination tests hold; refresh handler must reject a STALE-but-decodable refresh token only on exp, not generation.
- **VALIDATE**: `pnpm test:unit` (update `scenarios.logic.test.ts` + any seed assertions; add users-401-without-bearer case)

#### CREATE src/features/auth/store.ts + adapter.ts + api.ts + mock-jwt-adapter.ts (+ store.logic.test.ts)
- **IMPLEMENT**: per Patterns. `api.ts`: `loginEffect(creds)`/`refreshEffect(token)` — `HttpClientRequest.post` + `schemaBodyJson(LoginRequest)(creds)` + `HttpClientResponse.schemaBodyJson(Session)`, 4xx body → `ApiError`. `adapter.ts`: `AuthAdapter` interface + `AuthContext` type. `mock-jwt-adapter.ts` implements via `runEffect`.
- **VALIDATE**: `pnpm test:unit && pnpm lint`

#### CREATE src/features/auth/service.ts + service.logic.test.ts
- **IMPLEMENT**: single-flight per Patterns. Test (node, MSW server): seed store with token, `server.use(expiredTokenOnceOn("/api/users"))` + a refresh-call counter handler; fire TWO concurrent `getJson(users)` — both succeed, refresh hit EXACTLY once, store holds generation+1 token. Sad: refresh 401 → both fail ApiError, store cleared, expired-handler called (spy).
- **GOTCHA**: re-check token INSIDE `withPermits(1)` or it serializes into N refreshes; retry at most once (no loops).
- **VALIDATE**: `pnpm test:unit`

#### CREATE src/features/auth/auth.ts + UPDATE router.tsx/__root.tsx + src/test/render.tsx + src/test/auth.ts
- **IMPLEMENT**: auth singleton per Patterns; RouterContext gains `auth: AuthContext`; `router.tsx` passes `{ queryClient, auth }`, adds `queryCache: new QueryCache({ onError })` (toast ApiError.message), registers session-expired handler. `render.tsx` builds test routers with the same auth object; `src/test/auth.ts` per Patterns.
- **VALIDATE**: `pnpm typecheck`

#### CREATE routes: _authenticated.tsx, _authenticated/index.tsx, _admin layouts, login.tsx; DELETE routes/index.tsx; UPDATE users api + dashboard
- **IMPLEMENT**: per Patterns (guard, RBAC, login route+form, dashboard move + count card via `usersQueryOptions`). i18n keys en+fr.
- **GOTCHA**: route tree regenerates on `vite build`/dev — run `pnpm exec vite build` before typecheck; `Link to="/admin"` etc. only typecheck after regen. Login page renders inside the shell (it's under root, not under _authenticated) — acceptable & matches public pages.
- **VALIDATE**: `pnpm exec vite build && pnpm typecheck && pnpm lint`

#### UPDATE shell: nav.ts (requiredRole + visibleNavEntries + nav.logic.test.ts cases), app-sidebar.tsx, header.tsx (user menu)
- **IMPLEMENT**: per Patterns; admin nav entry; header user menu with logout.
- **VALIDATE**: `pnpm test:unit && pnpm typecheck`

#### UPDATE src/stores/prefs.ts (remove session placeholder) + prefs.logic.test.ts
- **VALIDATE**: `pnpm test:unit`

#### CREATE/UPDATE browser tests + e2e
- **IMPLEMENT**: `login-form.test.tsx` (validation errors a11y-wired, invalid creds banner, pending state, axe); `auth-gating.test.tsx` (unauth `/` → login with redirect search; `loginAs("member")` → dashboard renders, `/admin` → forbidden; `loginAs("admin")` → admin page; nav hides Admin for member, shows for admin; logout via header menu returns to login); UPDATE `index.test.tsx` tests to `loginAs` first; UPDATE `e2e/smoke.spec.ts` (boot → redirected to login → login → dashboard + axe); CREATE `e2e/auth.spec.ts` (full journey: login → dashboard count visible → admin page (admin) → logout → guard bounces; expired-token journey via `network.use(expiredTokenOnceOn("/api/users"))` → count still renders after transparent refresh).
- **GOTCHA**: each browser test file = fresh module graph but SHARED localStorage; auth store is memory-only so no cross-file bleed; call `logoutTestSession()` in tests that need anon state after a `loginAs`.
- **VALIDATE**: `pnpm test:component && pnpm e2e`

#### CREATE docs (ADR 0008, auth-adapters guide, feature README) + UPDATE mocks README
- **IMPLEMENT**: ADR 0008 (mock-first adapter, module-functional AuthService refining ADR 0002, memory-only token); `docs/auth-adapters.md` (Clerk + generic-OIDC mapping to AuthAdapter; PROMINENT production note: real refresh tokens belong in httpOnly cookies — MSW can only approximate); `src/features/auth/README.md` (flow diagram: login → store → bearer → 401 → single-flight refresh).
- **VALIDATE**: `test -f docs/decisions/0008-mock-first-auth-adapter.md && test -f docs/auth-adapters.md`

### Testing strategy
- **Unit (node)**: jwt codec (roundtrip/tamper/expiry/garbage); store actions + rolesOf; single-flight (1 refresh for N concurrent 401s; rotation lands in store; refresh-failure clears + notifies); requireAuth (missing/garbage/expired/valid); visibleNavEntries (member vs admin vs anon); scenarios rotation updated to claims.
- **Component (browser)**: login form happy/sad/pending/axe; guard redirect carries `redirect` search; RBAC member→/admin→forbidden; nav role-filtering; logout journey; dashboard count renders authed.
- **E2E**: smoke (gated boot→login→dashboard+axe); auth journey + expired-token transparent refresh.
- **Edge cases**: refresh token itself expired → session-expired path; 401 retry happens at most once (a second 401 after refresh fails the request, no loop); already-authed visit to /login bounces; deep-link to /admin unauthenticated → login → returnTo replays to /admin then RBAC evaluates.

### Validation commands
- **L1 — style**: `pnpm lint`
- **L2 — typecheck**: `pnpm typecheck`
- **L3 — tests**: `pnpm test` ; `pnpm e2e`
- **L4 — build/manual**: `pnpm build` ; `pnpm dev` → anon visit `/` redirects to login; login as admin (`admin@example.com`/`Pa55word!`) lands back on `/`; count card renders; Admin nav visible, `/admin` renders; logout → login; login as member → Admin hidden, `/admin` → 403; `git check-ignore .claude CLAUDE.md .agents AGENTS.md NOW.md`
