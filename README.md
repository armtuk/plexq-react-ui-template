# Plexq React UI Template

A best-in-class **reference template for React SPAs** — a teaching artifact, not a product.
It demonstrates current (2026) best-practice choices with written rationale, exercised
through realistic auth-gated pages: data tables, rich-text editing, drag-and-drop, charts,
flow diagrams, nested settings, full auth flows, i18n, and accessibility-first testing.

The quality bar: zero WET code, zero hacks, no raw inline `useEffect`, no half-rendered
auth states. Auth → page data → render ordering is structural (TanStack Router
`beforeLoad`), not conventional.

## Quickstart

Requires Node 24+ (see `.nvmrc`) and pnpm 10.

```sh
pnpm install
pnpm dev        # serve on Vite 8 with the embedded mock API
pnpm build      # typecheck (tsc -b) + production build
pnpm preview    # serve the production build
pnpm lint       # Biome check (lint + format + import organizing)
pnpm typecheck  # tsc --noEmit
```

There is no backend to set up — MSW v2 is the API (dev, tests, and demo all share one
handler set). Environment variables are validated at boot by `src/config/env.ts`; every
variable is documented in `.env.example`, and a missing required variable fails the boot
with an error naming it.

## Stack

| Concern | Choice |
| :--- | :--- |
| Build / language | Vite 8 (Rolldown) · React 19 · TypeScript 6 · pnpm |
| Routing / data | TanStack Router v1 (file-based) + TanStack Query v5 |
| Components / styling | shadcn/ui on Base UI primitives · Tailwind v4 (CSS-first) · CVA |
| Schema / contract | Effect Schema (one schema → types, validation, forms, wire) |
| HTTP | Effect HttpClient (`@effect/platform`) via an app `ManagedRuntime` |
| Forms | TanStack Form v1 + Effect Schema |
| State | Zustand v5 (session + UI prefs only) |
| i18n | i18next 26 + react-i18next 17 (typed keys) |
| Mock API | MSW v2 + @mswjs/data |
| Testing | Vitest 4 (node + browser mode) · Playwright E2E + axe |
| Lint / format | Biome v2 |
| CI / upgrades | CircleCI · Renovate |

## Why these choices?

Every major decision is recorded as an ADR in [`docs/decisions/`](docs/decisions/) —
including the trade-offs and the alternatives rejected. Start with
[ADR 0001](docs/decisions/0001-effect-schema-as-contract-foundation.md) (Effect Schema as
the contract foundation) and [ADR 0007](docs/decisions/0007-pure-spa-msw-architecture.md)
(pure-SPA + MSW architecture).

## Project structure

```text
src/
  components/ui/   shadcn/ui primitives (Base UI, data-slot convention)
  config/          boot-time configuration (schema-validated env)
  features/        feature modules: <domain>/{api,components,hooks,types}
  lib/             app-wide plumbing (cn, schema helpers, Effect runtime)
  routes/          TanStack Router file-based routes
e2e/               Playwright end-to-end + accessibility audits
docs/decisions/    Architecture Decision Records
```

Each directory carries a README explaining its role and boundaries.
