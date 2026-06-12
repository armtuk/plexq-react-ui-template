---
id: RUT-89
title: Auth Core & Route Gating
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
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
