# 0008 — Mock-first pluggable AuthAdapter; module-functional AuthService

Date: 2026-06-12 · Status: accepted · Amends: 0002, 0007

## Context

The template needs full auth flows (login, gating, RBAC, refresh) while staying a pure
client-side SPA with no real backend (ADR 0007). Real providers (Clerk, generic OIDC)
require tenants and network, which breaks offline boot and deterministic tests.

## Decision

1. **A pluggable `AuthAdapter` boundary with exactly one shipped implementation** — the
   mock-JWT adapter (`src/features/auth/mock-jwt-adapter.ts`) over the MSW auth endpoints.
   Clerk and generic-OIDC mappings onto the same surface are **documented, not wired**
   (`docs/auth-adapters.md`).
2. **JWT-shaped, unsigned mock tokens.** The MSW handlers mint
   `header.payload.mock-signature` tokens whose claims (`sub`, `email`, `role`,
   `generation`, `exp`) drive client-side expiry checks and RBAC. Rotation stays a pure
   function of the presented token (the `generation` claim) — no token store to drift.
3. **The access token lives in memory only** (a non-persisted Zustand store,
   `src/features/auth/store.ts`) per OWASP guidance — never localStorage. Consequence: a
   full page load starts unauthenticated; e2e journeys must log in through the UI.
4. **The AuthService is module-level Effect functions, not a `Context.Tag` layer**
   (`src/features/auth/service.ts`). ADR 0002 sketched a Semaphore/Deferred "AuthService
   layer"; the implementation keeps the Semaphore single-flight but skips the Layer/DI
   ceremony — a web SPA with one runtime gains nothing from service injection here, and
   `Effect.Service` is still marked experimental in Effect 3.21.
5. **Single-flight refresh = `withPermits(1)` + re-check inside the permit.** The winner
   refreshes; queued fibers find the rotated token and skip the network. A failed request
   is retried at most once. Refresh failure clears the session and notifies a handler the
   router registers (no service→router import cycle).

## Consequences

- Deterministic, offline auth demos: two seeded credential pairs
  (`admin@example.com` / `member@example.com`, password `Pa55word!`) with distinct roles.
- The mock differs from production in one prominent way: **real refresh tokens belong in
  httpOnly cookies set by the server.** MSW cannot set httpOnly cookies, so the mock
  returns the refresh token in the body and keeps it in memory. `docs/auth-adapters.md`
  documents the production translation.
- `features/auth` doubles as the app's request infrastructure: other features' API
  modules import its `getJson`/`authedRequest` — the one sanctioned cross-feature import
  (see `src/features/README.md`).
