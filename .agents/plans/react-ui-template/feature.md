---
id: recE8rV5iXlpPdtPh
title: React UI Reference Template
type: feature
status: Implementing
parent: none
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Feature: React UI Reference Template

## Definition

### Problem

Every new React UI project re-derives the same decisions — routing, auth gating, data
loading order, form handling, i18n, testing strategy, component decomposition — and most
templates in the wild demonstrate scaffolding, not judgment. We need a reference template
that encodes **best-in-class 2026 choices with written rationale**, exercises them through
realistic pages, and is held to teaching-artifact quality: zero WET code, zero hacks, no
useEffect misuse, no half-rendered auth states. The repo doubles as the living companion to
the react.md guidance in plexq-ai-resources.

### Goals

- Demonstrate the canonical **auth → page data → render** ordering with TanStack Router
  (`beforeLoad` gating, loader `ensureQueryData`, zero flash of protected content).
- Exercise every common UI surface: tables (client- and server-paginated), rich-text +
  markdown editing, drag-and-drop ordering, line chart, flow diagram, deeply nested
  settings editing, full auth flows, public pages.
- Exemplary decomposition per react.md: variant primitives, slot composition, no prop
  bags, rule-of-three extraction, named-hook-only effects.
- i18n (i18next, typed keys) and accessibility (roles, labels, keyboard, SR announcements,
  axe audits) as defaults, not add-ons.
- Meaningful tests only: behavior-focused component tests (Vitest 4 browser mode) +
  Playwright E2E + a11y audits; components designed for role-based selection in both.
- Effective page-level and API-level error handling: route error components, normalized
  API errors, 401 refresh, sad-path demos via MSW scenarios.
- Evergreen: newest stable everything (Vite 8, React 19, TS 6), Renovate rolling upgrades.
- Decisions recorded as ADRs; docs suite makes the template a teaching artifact.

### Solution summary

A pure client-side SPA (no SSR) with an embedded MSW v2 + @mswjs/data mock API giving
dev/test/demo parity. Stack (researched 2026-06-10, decided with user — full record in
`.claude/cache/decisions.md`):

| Concern | Choice |
| :--- | :--- |
| Build / lang | Vite 8 (Rolldown), React 19, TypeScript 6, pnpm |
| Routing / data | TanStack Router v1 (file-based) + TanStack Query v5; URL search params as table state |
| Components / styling | shadcn/ui on **Base UI** primitives (t3code path), Tailwind v4 CSS-first, CVA + tailwind-merge |
| Auth | Pluggable `AuthAdapter` + mock-JWT default; RBAC via pathless layout routes; in-memory access token |
| Forms / validation | TanStack Form v1 + **Effect Schema** (v3 stable; single schema → types + validation + form + contract; ADR 0001) |
| Rich text | Lexical + @lexical/markdown (WYSIWYG + markdown view) |
| Editor-adjacent | CodeMirror 6 for raw-JSON settings tab |
| DnD / charts / flow | @dnd-kit/core · shadcn charts (Recharts v3) · @xyflow/react v12 |
| State | Zustand v5 (session + UI prefs only); server state stays in Query |
| i18n | i18next 26 + react-i18next 17, typed keys, pre-init, lazy namespaces |
| HTTP | **Effect HttpClient** (`@effect/platform` FetchHttpClient) via an app `ManagedRuntime`; bodies decoded with the shared Effect Schemas; single-flight 401 refresh in an Effect `AuthService`; normalized typed `ApiError` (ADR 0002) |
| Mock API | MSW v2 + @mswjs/data (dev, tests, deployable demo) |
| Tests | Vitest 4 (node unit + browser-mode components, Playwright provider) · Playwright E2E + @axe-core/playwright |
| Lint / format | Biome v2 |
| CI / upgrades | CircleCI · Renovate (automerge minor/patch gated on CI) |

Structure follows the bulletproof-react consensus: `src/features/<domain>/…`, shared
`src/components/ui`, `src/lib` (incl. the app `ManagedRuntime` in `src/lib/runtime.ts`), Effect-Schema-validated `src/config/env.ts`, file-based
`src/routes/` with pathless `_authenticated`/`_admin` layouts and a `$.tsx` catch-all,
colocated unit tests, top-level `e2e/`. Pages: dashboard, two table views, detail+editor,
DnD list, line chart, flow diagram, client settings (3-level), login + register +
forgot/reset + verify, profile + account settings, about, privacy, 404/403/500.

### Out of scope

- A real backend, real auth tenant, or persistence beyond the mock API (adapters for
  Clerk / generic OIDC are documented, not wired).
- SSR / TanStack Start, React Compiler (explicitly omitted by decision), dynamic theming.
- Payments (Stripe), onboarding wizard, notifications center, audit log.
- Migrating other repos to this template's conventions.

### Acceptance criteria

- Navigating to any protected route unauthenticated never renders protected content — not
  one frame — and redirects to login carrying a working `returnTo`.
- Role-insufficient access lands on a 403 page; unknown routes land on 404; a thrown
  render/loader error lands on a styled error boundary with retry — all localized.
- Every demo page loads data via route loader + Query (no fetch-in-effect anywhere); a
  global grep for raw inline `useEffect` in page components returns only named custom hooks.
- Both table pages drive filter/sort/pagination from URL search params (deep-linkable,
  back-button-correct).
- The settings page round-trips: form edits ↔ raw-JSON edits stay consistent, invalid
  JSON or schema violations show field/inline errors and block save; save failure (MSW
  error scenario) surfaces a toast and preserves edits.
- MSW scenario switches demonstrate: 500 on list, 401 mid-session (token refresh then
  retry; logout on refresh failure), slow responses (skeletons), empty datasets (empty states).
- `pnpm test` (unit + browser component) and `pnpm e2e` pass; axe audits report zero
  violations on every page; all tests assert behavior via role-based queries.
- Every user-facing string (incl. aria-labels, placeholders) flows through typed `t()`;
  switching language live updates all chrome including SR announcements.
- Biome, typecheck, knip, and CircleCI pipeline green; Renovate config validates.
- Each major decision has an ADR in `docs/decisions/`.

## Plan

### Approach overview

Foundation first (scaffold, then test harness + mock API) so every subsequent story lands
with tests against a working fake backend. The shell story establishes navigation, i18n,
and error surfaces that all pages plug into; auth-core then installs the gating layer the
remaining pages sit behind. After that, page stories are largely independent and parallel:
tables, detail+editor, DnD, visualizations, settings. A final hardening story consolidates
docs/ADRs and runs the full audit sweep. Stories deliver vertically: each page story
includes its MSW handlers, i18n keys, component tests, E2E spec, and a11y audit — no
"testing later" story for page behavior.

### Story decomposition

Ordered by dependency. Each is a coherent ~1hr-review increment (not a micro-PR).

1. **foundation-scaffold** (RUT-86) — Vite 8 + React 19 + TS 6 + pnpm + Tailwind v4 +
   shadcn (Base UI) + Biome + Effect Schema env validation + CircleCI + Renovate; README + seed ADRs.
2. **test-harness-mock-api** (RUT-87) — Vitest node/browser projects, Playwright E2E +
   axe, MSW v2 + @mswjs/data mock API (pagination, auth, error/slow scenarios), shared
   test helpers + exemplar fixtures.
3. **app-shell-i18n** (RUT-88) — typed i18next bootstrap, header + two-level sidebar nav,
   public about/privacy, 404/403/500 + pending components, toasts, language switcher,
   Zustand prefs store, dashboard stub.
4. **auth-core-gating** (RUT-89) — AuthAdapter + mock JWT, Effect HttpClient + 401 refresh, router
   context, `_authenticated`/RBAC layouts, login, returnTo, session-expiry UX.
5. **auth-flows-account** (RUT-90) — register, forgot/reset password, email verify,
   profile, multi-section account settings.
6. **data-tables** (RUT-91) — client- and server-paginated table pages, URL state,
   composed toolbar, skeletons/empty states.
7. **detail-rich-text** (RUT-92) — detail view with Lexical WYSIWYG + markdown view,
   controlled external-write pattern, save mutation.
8. **dnd-list-ordering** (RUT-93) — @dnd-kit sortable list, keyboard + localized SR
   announcements, optimistic reorder with rollback.
9. **visualizations-dashboard** (RUT-94) — line chart page, flow diagram page, dashboard
   home cards + skeleton/empty demos.
10. **client-settings-editor** (RUT-95) — recursive Effect-Schema-driven renderer (adapted from
    matchfit-ui's Zod renderer, rebuilt controlled on Schema AST + typed annotations),
    tabs→accordion→fields UX, CodeMirror raw-JSON tab, role-gated.
11. **docs-adrs-hardening** (RUT-96) — docs suite, ADR consolidation, knip pass, upgrade
    playbook, final a11y/i18n audit sweep.

### Risks

- **Base UI maturity**: v1.x is young; some shadcn community examples are Radix-flavored
  and need translation. Mitigation: t3code is a proven full-scale reference; decision ADR
  records the Radix fallback path.
- **Lexical external-write ergonomics**: no stable controlled `setValue`; the
  markdown↔WYSIWYG toggle uses the remount-via-`key` pattern (history loss on mode
  switch is accepted and documented). Watch for update loops in the OnChange plugin.
- **Vitest browser mode + MSW interplay**: worker fixture pattern required; E2E must run
  with the MSW worker disabled (Playwright `page.route` or real handlers). Known-good
  recipes cached in `.claude/cache/research.md`.
- **Recharts v3 / dnd-kit churn**: v3 breaking changes vs most online examples; dnd-kit's
  next-gen rewrite is pre-stable (we stay on @dnd-kit/core 6.x). Renovate may propose the
  rewrite packages — pin/ignore rules needed.
- **Scope breadth**: 11 stories is a large feature; page stories are deliberately
  parallelizable after RUT-89, and each is independently shippable.
- **Effect Schema as the schema layer**: chosen over Zod for the owned full-stack contract
  (ADR 0001); costs bundle over Zod and carries a v3→v4 migration on the horizon. Mitigation:
  v3 stable now, annotation/branding wrapped behind `src/lib/schema.ts`, integration de-risked
  in `spikes/effect-schema-foundation/` (13 tests + clean typecheck on `effect@3.21.3`). The
  v3-vs-v4 gate lives in RUT-95 (settings renderer annotation ergonomics).
- **Effect HttpClient + the Query bridge** (ADR 0002): replacing ky pulls a `ManagedRuntime`
  into the app and makes `queryFn` run Effects (`runtime.runPromise`), bridging two async
  models. Mitigation: keep it to one ~30-line helper; TanStack Query still owns caching/retry/
  invalidation; the 401-refresh `AuthService` (Semaphore/Deferred) is the only bespoke piece.
  Atoms/RPC/streaming stay out — adoption is bounded at "medium," not "full."
