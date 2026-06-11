# 7. Pure client-side SPA with MSW as the API

- **Status:** Accepted — 2026-06-11
- **Deciders:** Alex Turner.
- **Scope:** application architecture: rendering model and backend strategy.

## Context

A reference template must boot anywhere, offline, with zero accounts or infrastructure —
and its tests must be deterministic. Server-side rendering (Next.js, TanStack Start) and a
real backend would each add an operational dependency that teaches nothing this template is
about: its subject matter is client architecture — auth → page data → render ordering,
URL-as-state, schema-driven forms, accessibility-first testing.

## Decision

Build a **pure client-side SPA** (Vite 8 static build, no SSR) with **MSW v2 +
@mswjs/data** as the entire API: the same handler set serves dev, Vitest browser-mode
component tests, and a deployable demo. The mock layer models a stateful backend
(pagination, auth/JWT, error and slow-response scenarios) driven by the same Effect Schemas
as the app (ADR 0001). Auth is a pluggable `AuthAdapter` with a mock-JWT default; real
providers (Clerk, generic OIDC) are documented as adapters, not wired.

## Consequences

- **Positive:** `pnpm install && pnpm dev` is the entire setup; dev/test/demo parity from
  one handler set; sad paths (500s, 401 refresh, slow responses, empty datasets) are
  switchable scenarios rather than hard-to-reproduce states.
- **Negative (accepted):** no SSR/streaming patterns are demonstrated; the network layer is
  a simulation — latency, CORS, and infrastructure concerns are out of scope.
- **Neutral:** swapping MSW for a real backend is the intended adoption path — the HTTP
  client (ADR 0002) and schemas don't change, only the base URL.

## Links

- [MSW](https://mswjs.io/) · [@mswjs/data](https://github.com/mswjs/data)
- Feature definition: `.agents/plans/react-ui-template/feature.md`
