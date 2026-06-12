---
id: RUT-86
title: Foundation & Toolchain Scaffold
type: story
status: Implementation Adjustment
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: Foundation & Toolchain Scaffold

## Definition

### User story
As a developer adopting this template
I want a fully configured modern toolchain that boots, lints, typechecks, and builds cleanly out of the box
So that every later feature lands on rails and I inherit current best-practice config rather than re-deriving it.

### Acceptance criteria
- `pnpm install && pnpm dev` serves a minimal app on Vite 8 (Rolldown) + React 19 + TypeScript 6 (`strict`, `moduleResolution: bundler`, `~/*` path alias); `pnpm build && pnpm preview` works.
- Tailwind v4 CSS-first config (`@theme` in CSS, `@tailwindcss/vite`, no JS config file); shadcn/ui initialized on **Base UI** primitives (`--base base`) with `cn`, CVA, tailwind-merge, and a seed set of ui/ components (button, field, dialog) carrying the `data-slot` convention.
- `src/config/env.ts` validates `import.meta.env` with **Effect Schema** (`effect/Schema`, v3 stable — the template's single schema layer per ADR 0001) and fails loudly at boot on missing/invalid vars; `.env.example` documents every variable. Optional vars use `Schema.optionalWith(…, { default })` for decode-time defaults.
- `src/lib/runtime.ts` exposes the app **`ManagedRuntime`** providing `FetchHttpClient` (`@effect/platform` — Effect's `HttpClient` replaces ky, ADR 0002), plus a thin `runEffect` helper used as the TanStack Query `queryFn`/`mutationFn` bridge. `runEffect` runs via `runPromiseExit` + `Cause.squash` so Query's `onError` sees the bare typed error, not Effect's `FiberFailure` wrapper (spike finding). A placeholder typed `ApiError` (`Schema.TaggedError`) is the request error channel. Auth wiring lands in RUT-89.
- Biome v2 is the single lint+format tool; `pnpm lint`/`pnpm format` clean; pre-commit hook runs Biome on staged files; pre-push runs typecheck.
- CircleCI pipeline: install (pnpm cache) → lint → typecheck → build, green on the scaffold; status checks reported to GitHub.
- Renovate config: `config:best-practices`, non-major grouping, automerge minor/patch gated on CI, pin/ignore rules for known-risky packages (e.g. `@dnd-kit/react` pre-stable line).
- README states purpose + quickstart; `docs/decisions/` seeded with ADRs for: Effect Schema as the contract foundation (ADR 0001 — already written), Effect HttpClient over ky (ADR 0002 — already written), Base UI over Radix, Biome over ESLint, CircleCI, React Compiler omitted, pure-SPA + MSW architecture.
- Failure modes: a missing required env var produces a readable boot error naming the variable (not a blank page); CI fails on lint/typecheck violations.

### Notes / Open questions
- Node floor: Vite 8 requires Node 20.19+/22.12+ — pin in `package.json` engines + `.nvmrc`.
- Choose shadcn visual style at init (Vega default vs Mira compact à la t3code) — decide at /plan-story.
- Project structure (features/, components/ui, lib/, routes/) is established here as empty scaffolding with placeholder READMEs explaining each directory's role (bulletproof-react pattern).
- NEVER stage `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md` (global rule) — ensure .gitignore covers them from the start.
- **Schema layer = Effect Schema v3 stable** (`effect`), replacing Zod (ADR 0001; integration verified in `spikes/effect-schema-foundation/` — 13 tests + clean typecheck on `effect@3.21.3`). Install `effect`; wrap branded-ID and annotation helpers behind a small local module (e.g. `src/lib/schema.ts`) so a future v3→v4 move touches one file. Use `Schema.optionalWith` (never `Schema.optional`) wherever a schema feeds TanStack Form/Router (TanStack/form#1735). v3-vs-v4 gate: default **v3 stable** unless RUT-95 finds v3 annotation introspection too clunky for the settings renderer (then flip to v4 beta).

### Decisions settled at /plan-story (2026-06-11)
- **shadcn style = `base-mira`** (Base UI + Mira compact, t3code-consistent). `components.json` `"style"` uses the combined `{library}-{style}` format; the old `new-york`/`default` format is deprecated.
- **Typecheck gate = `tsc` (TS 6.0.3)** + an optional `typecheck:fast` (`tsgo` / `@typescript/native-preview`) script. `tsc`/tsserver keeps the `@effect/language-service` editor plugin working (tsgo's native LS has no tsserver-plugin support).
- **Scaffold routing boundary:** scaffold wires the *build/runtime plumbing* + a minimal TanStack Router (`__root` + a single `index` route) so the file-based rail and `routeTree.gen` exist and build/CI exercise them. The real nav/shell/error routes are **`app-shell-i18n`**'s job; auth context is **`auth-core-gating`**'s. Do not build nav/layouts here.

## Plan

> Greenfield. No `src/` yet — the richest reference is the **proven spike** at
> `spikes/effect-schema-foundation/` (working `effect` + `@effect/platform` patterns and
> resolved versions) plus ADR 0001/0002 and `.claude/cache/research.md`. This story
> *promotes* the spike's env/schema/runtime patterns into real `src/`, then stands up the
> Vite 8 + Tailwind v4 + Base UI + Biome + CI toolchain around them.

### Architectural constraints — VERIFY BEFORE WRITING ANY TASK
(from `.agents/general.md`, `.agents/frameworks/react/react.md`, `.agents/languages/typescript/*`)
- **Functional / pure** — pure static functions where possible; `map/filter/flatMap` over imperative mutation; no output args; no garbage temporaries. (`general.md:15-17`, `typescript.md:11,35-43`)
- **Gather → Compute → Persist** — config validation runs at boot (gather/compute) and is separate from render (persist). (`general.md:18-47`)
- **Errors as values** — expected failures are tagged unions; under Effect use `_tag` / `Schema.TaggedError`, not thrown exceptions. (`formatting.md:17-58`, `typescript.md:28`)
- **No raw inline `useEffect`** — derive-in-render › event handler › library › named hook w/ cleanup. (`react.md:42-48`)
- **One primitive + variants (CVA + `cn`)**, **slot composition not prop bags**, never hand-roll focus/ARIA — use Base UI primitives. (`react.md:104-106,129-131`)
- **TS conventions** — `~/*` alias → `src/*`; `.ts` extensions in relative imports + `allowImportingTsExtensions`; **no semicolons** (Biome `asNeeded`); no `private` methods. (`typescript.md:7-9,31`)
- **Logging** — well-formed JSON `{level,env,timestamp,service,(requestId)}`; error logs include offending value + expected/actual. (`logging.md:5-24`)
- **NEVER stage** `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md` — `.gitignore` covers them from commit #1.

### Files to read — READ THESE BEFORE IMPLEMENTING
- `spikes/effect-schema-foundation/src/schemas.ts` — Why: exact Schema patterns to promote (`Env` + `optionalWith` defaults, branded-ID factory, `field()` annotation helper, `ApiError` via `Schema.TaggedError`).
- `spikes/effect-schema-foundation/src/http.ts` — Why: `ManagedRuntime.make(FetchHttpClient.layer)`, `HttpClientResponse.schemaBodyJson`, and the `runEffect` bridge (`runPromiseExit` + `Cause.squash`) to mirror into `src/lib/runtime.ts`.
- `spikes/effect-schema-foundation/package.json` — Why: resolved compatible versions (`effect@3.21.x`, `@effect/platform@0.96.x`, `@tanstack/query-core@5.101.x`).
- `docs/decisions/0001-effect-schema-as-contract-foundation.md`, `docs/decisions/0002-effect-httpclient-over-ky.md` — Why: the decisions this scaffold instantiates + the seed-ADR set.
- `.claude/cache/research.md` (toolchain + Effect-in-React sections) and `.claude/cache/decisions.md` — Why: the full settled stack and version research.
- `.agents/general.md`, `.agents/frameworks/react/react.md`, `.agents/languages/typescript/*.md` — Why: the constraints above.

### Files to create
- **Root config:** `package.json`, `.nvmrc`, `.gitignore`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `biome.json`, `components.json`, `renovate.json`, `lefthook.yml`, `index.html`, `.env.example`, `README.md`
- **CI:** `.circleci/config.yml`
- **App:** `src/main.tsx`, `src/styles.css`, `src/config/env.ts`, `src/lib/cn.ts`, `src/lib/schema.ts`, `src/lib/runtime.ts`, `src/components/ui/{button,dialog,field}.tsx` (via shadcn add), `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/routeTree.gen.ts` (generated)
- **Structure stubs:** placeholder `README.md` in `src/features/`, `src/components/ui/`, `src/lib/`, `src/config/`, `src/routes/`, `e2e/` (each explains the dir's role — bulletproof-react pattern)
- **Seed ADRs:** `docs/decisions/0003-base-ui-over-radix.md`, `0004-biome-over-eslint.md`, `0005-circleci.md`, `0006-react-compiler-omitted.md`, `0007-pure-spa-msw-architecture.md` (0001/0002 already written)

### Relevant documentation
- [Vite 8 migration](https://vite.dev/guide/migration) — Why: `build.rolldownOptions`, `oxc` config, native `resolve.tsconfigPaths`, Node 20.19+/22.12+ floor.
- [`@vitejs/plugin-react` CHANGELOG](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/CHANGELOG.md) — Why: v6 is Oxc-only (no Babel), requires Vite 8.
- [Tailwind v4 Vite](https://tailwindcss.com/docs/installation/using-vite) — Why: `@tailwindcss/vite` + `@import "tailwindcss"` + `@theme`, no JS config, class-dark via `@custom-variant`.
- [shadcn Base UI changelog](https://ui.shadcn.com/docs/changelog/2026-01-base-ui) + [components.json](https://ui.shadcn.com/docs/components-json) — Why: `init --base base`, `"style": "base-mira"`, `data-slot`.
- [Base UI releases](https://base-ui.com/react/overview/releases) — Why: GA v1.x, package `@base-ui/react`, `asChild` removed / `checked` strict-boolean caveats.
- [Biome v2](https://biomejs.dev/) — Why: single lint+format binary, `biome.json`, organize-imports, `semicolons: "asNeeded"`.
- [TanStack Router file-based](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing) + [Query](https://tanstack.com/query/latest) — Why: `@tanstack/router-plugin/vite`, `routeTree.gen`, `__root` context injection.
- [Renovate config:best-practices](https://docs.renovatebot.com/upgrade-best-practices/) — Why: preset + pin/ignore rules.

### Patterns to follow
- **`cn`** = `twMerge(clsx(inputs))` in `src/lib/cn.ts`; every `ui/` primitive composes classes through it.
- **CVA variant primitive** — `button.tsx` exposes `variant`/`size` via `class-variance-authority`; no semantic clones. (`react.md:105`)
- **`data-slot`** on every primitive part (kebab-case); no `forwardRef` (React 19). Style nested parts via `[data-slot="…"]` + Tailwind `data-*` variants.
- **Env decode at boot** — mirror `spikes/.../src/schemas.ts` `Env`: `Schema.Struct` + `Schema.optionalWith(…, { default })`; `Schema.decodeUnknownSync(Env)(import.meta.env)` at module load in `src/config/env.ts`; on `ParseError`, throw an `Error` whose message names the offending var (readable boot failure, not blank page).
- **Runtime + bridge** — mirror `spikes/.../src/http.ts`: `export const appRuntime = ManagedRuntime.make(FetchHttpClient.layer)`; `runEffect` via `runPromiseExit` + `Cause.squash`; `ApiError extends Schema.TaggedError`.
- **Branded IDs / annotations** — promote the `makeEntityId` brand factory + `field()` annotation helper into `src/lib/schema.ts` (single chokepoint for a future v3→v4 move).

### Codebase irregularities to ignore
- **The spike's style is not the house style.** It uses `.js` import specifiers and semicolons (defaults). Promote its *logic*, but write template code with **`.ts` import extensions** (+ `allowImportingTsExtensions`) and **no semicolons** (Biome `asNeeded`).
- **Stale Zod/ky references** in `.agents/frameworks/react/react.md` (must-include list) and early `.claude/cache/research.md` sections are superseded by ADR 0001 (Effect Schema) and ADR 0002 (`@effect/platform`).
- **`code-file-organization.md`** shows flat `src/<feature>/`; this template uses `src/features/<domain>/{api,components,hooks,types}` (research consensus + feature.md). Story wins.
- **`object-types.md`** header says "General Rules for NestJS" — ignore the NestJS framing; the object taxonomy is general.
- **shadcn `new-york`/`default` style strings are deprecated** → use `base-mira`.

### Step-by-step tasks
Execute in order. Each is independently validatable.

#### CREATE package.json
- **IMPLEMENT**: `type: module`; `engines.node: ">=24"`; `packageManager: pnpm@10`; scripts — `dev: vite`, `build: tsc -b && vite build`, `preview: vite preview`, `lint: biome check`, `format: biome format --write`, `typecheck: tsc --noEmit`, `typecheck:fast: tsgo --noEmit`, `prepare: lefthook install`.
- **GOTCHA**: build runs typecheck via `tsc -b` then `vite build`; with `allowImportingTsExtensions` + `noEmit`, use a `tsconfig` with `"noEmit": true` (Vite emits, not tsc).
- **VALIDATE**: `node -e "JSON.parse(require('fs').readFileSync('package.json','utf8'))"`

#### ADD dependencies (pnpm)
- **IMPLEMENT**: deps — `react@^19.2`, `react-dom@^19.2`, `effect@^3.21`, `@effect/platform@^0.96`, `@tanstack/react-router@^1.170`, `@tanstack/react-query@^5.101`, `tailwindcss@^4.3`, `@tailwindcss/vite@^4.3`, `class-variance-authority`, `clsx`, `tailwind-merge`, `@base-ui/react@^1.5`. devDeps — `vite@^8`, `@vitejs/plugin-react@^6`, `@tanstack/router-plugin@^1.170`, `typescript@^6.0.3`, `@typescript/native-preview`, `@effect/language-service`, `@biomejs/biome@^2`, `lefthook`, `@types/node`.
- **GOTCHA**: `@base-ui/react` (NOT the pre-1.0 `@base-ui-components/react`); shadcn `add` will also pull primitives as needed.
- **VALIDATE**: `pnpm install && pnpm ls effect @effect/platform vite typescript`

#### CREATE .nvmrc + .gitignore
- **IMPLEMENT**: `.nvmrc` = `24`. `.gitignore` includes `node_modules`, `dist`, `*.local`, `.env`, `.env.*` (not `.env.example`), AND `/.agents/`, `/.claude/`, `/CLAUDE.md`, `/AGENTS.md`, `spikes/*/node_modules`.
- **VALIDATE**: `git check-ignore .claude CLAUDE.md .agents AGENTS.md` (prints all four)

#### CREATE tsconfig.json (+ tsconfig.node.json)
- **IMPLEMENT**: `target/lib ES2023` + `DOM`, `module ESNext`, `moduleResolution Bundler`, `jsx react-jsx`, `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`, `paths { "~/*": ["./src/*"] }`, `plugins: [{ "name": "@effect/language-service" }]`. `tsconfig.node.json` for `vite.config.ts`.
- **PATTERN**: spike `tsconfig.json` (same compiler flags minus `paths`/`plugins`).
- **VALIDATE**: `pnpm exec tsc --noEmit --showConfig >/dev/null`

#### CREATE vite.config.ts
- **IMPLEMENT**: `plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()]`; `resolve: { tsconfigPaths: true }` (Vite 8 native — no `vite-tsconfig-paths` plugin).
- **GOTCHA**: router plugin MUST precede `react()`. plugin-react v6 is Oxc-only — fine, no Babel config.
- **VALIDATE**: deferred to build task.

#### CREATE src/styles.css + index.html + src/main.tsx
- **IMPLEMENT**: `styles.css` → `@import "tailwindcss";` + `@custom-variant dark (&:where(.dark, .dark *));` + a small `@theme` (brand color + radius). `index.html` → root div + module script `/src/main.tsx`. `main.tsx` → import `./styles.css`, import `~/config/env.ts` (forces boot validation), create `QueryClient`, render `<QueryClientProvider><RouterProvider router={router} /></QueryClientProvider>`.
- **GOTCHA**: importing `env.ts` for its validation side effect must happen before render.
- **VALIDATE**: deferred to build/dev.

#### CREATE src/config/env.ts
- **IMPLEMENT**: `Env` `Schema.Struct` (e.g. `VITE_API_URL: Schema.String`, `VITE_APP_NAME: Schema.optionalWith(Schema.String, { default: () => "plexq-template" })`); `export const env = decode(import.meta.env)` where `decode` catches `ParseError` and rethrows an `Error` naming the missing/invalid key.
- **PATTERN**: `spikes/.../src/schemas.ts:Env` (lines for `Env`/`optionalWith`).
- **VALIDATE**: `pnpm exec tsc --noEmit`

#### CREATE src/lib/{cn,schema,runtime}.ts
- **IMPLEMENT**: `cn.ts` = `twMerge(clsx(...))`. `schema.ts` = `makeEntityId` brand factory + `field()` annotation helper (promoted from spike). `runtime.ts` = `appRuntime = ManagedRuntime.make(FetchHttpClient.layer)`, `runEffect` (`runPromiseExit` + `Cause.squash`), `ApiError` (`Schema.TaggedError`).
- **PATTERN**: `spikes/.../src/http.ts` (runtime/runEffect/ApiError), `spikes/.../src/schemas.ts` (brand/field).
- **GOTCHA**: rewrite import specifiers to `.ts`, drop semicolons.
- **VALIDATE**: `pnpm exec tsc --noEmit`

#### CREATE src/routes/__root.tsx + src/routes/index.tsx (minimal)
- **IMPLEMENT**: `__root` = `createRootRouteWithContext<{ queryClient: QueryClient }>()` rendering `<Outlet/>` + a root `errorComponent` stub. `index` = `createFileRoute('/')` rendering a placeholder that reads `env.VITE_APP_NAME` (proves env+boot). Router instance + `routeTree.gen` wired; pass `context: { queryClient }`.
- **GOTCHA**: this is the *minimal* rail only — nav/layouts/error pages are `app-shell-i18n`.
- **VALIDATE**: `pnpm build` (generates `routeTree.gen.ts`, bundles)

#### RUN shadcn init + seed components
- **IMPLEMENT**: `pnpm dlx shadcn@latest init --base base` then set `components.json` `"style": "base-mira"`, aliases to `~/*`; `pnpm dlx shadcn@latest add button dialog field`.
- **GOTCHA**: confirm generated primitives carry `data-slot`, use `cn`, and have no `forwardRef`/`asChild`.
- **VALIDATE**: `test -f src/components/ui/button.tsx && pnpm exec tsc --noEmit`

#### CREATE biome.json + lefthook.yml
- **IMPLEMENT**: `biome.json` — recommended rules, `formatter.enabled`, `javascript.formatter.semicolons: "asNeeded"`, organize-imports on. `lefthook.yml` — `pre-commit` runs `biome check --staged --write`; `pre-push` runs `pnpm typecheck`.
- **VALIDATE**: `pnpm lint && pnpm exec lefthook validate`

#### CREATE .circleci/config.yml + renovate.json
- **IMPLEMENT**: CircleCI — Node 24 image, pnpm store cache, jobs `install → lint → typecheck → build`. `renovate.json` — `{ "extends": ["config:best-practices"], "packageRules": [grouping minor/patch automerge], "ignoreDeps": ["@dnd-kit/react"] }`.
- **VALIDATE**: `pnpm dlx renovate-config-validator renovate.json`; `pnpm dlx js-yaml .circleci/config.yml >/dev/null` (or `circleci config validate` if CLI present).

#### CREATE seed ADRs + dir READMEs + root README
- **IMPLEMENT**: ADRs 0003-0007 (Nygard, short). Placeholder READMEs per dir (role explanation). Root README — purpose + quickstart + decision-matrix link to `docs/decisions/`.
- **VALIDATE**: `test -f docs/decisions/0003-base-ui-over-radix.md && test -f README.md`

#### REMOVE spikes/effect-schema-foundation (after promotion)
- **IMPLEMENT**: once `src/lib/{runtime,schema}.ts` + `src/config/env.ts` are in place and validated, delete the spike (its canonical patterns now live in `src/`). Keep ADR 0001/0002's references to it as historical.
- **GOTCHA**: do this LAST, after a green build, so the reference stays available during implementation.
- **VALIDATE**: `pnpm build` still green after removal.

### Testing strategy
This story sets up the toolchain, not feature tests (Vitest/MSW harness is **`test-harness-mock-api`**). Its "tests" are the toolchain validations below, plus:
- **Boot success**: `pnpm dev` + `pnpm preview` render the index route showing `VITE_APP_NAME`.
- **Boot failure (the AC failure mode)**: with a *required* var added to `Env` and absent from the environment, boot throws a readable `Error` naming that var (verify by temporarily adding a required `VITE_REQUIRED_PROBE` and running `pnpm build`/`dev` without it, then removing the probe).
- **Ignore safety**: `git check-ignore` confirms the four AI-config paths are ignored.

### Validation commands
Run all; expect zero errors.
- **L1 — style**: `pnpm lint` ; `pnpm format --write` (clean tree after)
- **L2 — typecheck**: `pnpm typecheck` (tsc) ; optional `pnpm typecheck:fast` (tsgo)
- **L3 — build/boot**: `pnpm build` (generates `routeTree.gen.ts`, bundles) ; `pnpm preview` (serves) ; `pnpm dev` (renders index)
- **L4 — config/manual**: `pnpm dlx renovate-config-validator renovate.json` ; `git check-ignore .claude CLAUDE.md .agents AGENTS.md` ; env-failure probe (above)

### Verified versions & config specifics (research 2026-06-11)
Pin these; they're current-GA and carry non-obvious gotchas.

**Versions:** `vite@8.0.16`, `@vitejs/plugin-react@6.0.2` (Oxc-only, no Babel), `tailwindcss`/`@tailwindcss/vite@4.3.0`, `typescript@6.0.3`, `@biomejs/biome@2.4.16`, `@base-ui/react@1.5.x` (shadcn CLI `4.11`), `@tanstack/react-router@1.170`, `@tanstack/router-plugin@1.168`, `@tanstack/react-query@5.101`, `effect@3.21`, `@effect/platform@0.96`; Node `cimg/node:24.16.0`, `pnpm@10`.

**tsconfig gotchas (TS6):** `types` now defaults to **`[]`** — MUST set `"types": ["vite/client"]` or `import.meta.env` is untyped. Also `isolatedModules`, `resolveJsonModule`, `skipLibCheck: true`, `references: [{ "path": "./tsconfig.node.json" }]`. `baseUrl` is deprecated — use `paths` only.

**biome.json (v2):** organize-imports lives at `assist.actions.source.organizeImports: "on"` (moved from v1); use `files.includes` (not `include`/`ignore`); set `javascript.formatter.semicolons: "asNeeded"` (repo convention) and `jsxRuntime: "transparent"`; **ignore `src/routeTree.gen.ts`** (generated). lefthook pre-commit: `pnpm biome check --write {staged_files}` + `stage_fixed: true`.

**Vite plugin order:** `tanstackRouter({ target: 'react', autoCodeSplitting: true })` MUST precede `react()`. Use `tanstackRouter` (the `TanStackRouterVite` export is deprecated). Vite 8 has native `resolve.tsconfigPaths` — do NOT add `vite-tsconfig-paths`.

**Router/Query bootstrap:** `createRouter({ routeTree, context: { queryClient }, defaultPreload: 'intent', defaultPreloadStaleTime: 0 })` — `defaultPreloadStaleTime: 0` is REQUIRED so Router doesn't skip loaders and bypass `ensureQueryData` (Query owns staleness). `QueryClientProvider` wraps `RouterProvider`. `__root` uses `createRootRouteWithContext<{ queryClient: QueryClient }>()`. `index.html` root div id must match `getElementById` in `main.tsx`.

**CircleCI:** `version: 2.1` (config v2 sunsets 2026-06-27). The `circleci/node` orb has NO native pnpm — enable via `corepack` and cache the **pnpm store** (`store-dir`) keyed on `pnpm-lock.yaml` checksum, not `node_modules`. `pnpm install --frozen-lockfile`.

**Renovate:** `config:best-practices` includes `:pinDevDependencies` (strips `^` from devDeps — intended; pairs with automerge). Gate automerge to non-pre-1.0 via `matchCurrentVersion: "!/^0/"`; disable `@dnd-kit/react` with `"enabled": false`. `platformAutomerge: true`; CI must pass before merge (default `automergeType: pr`).

**tsgo:** confirmed unfit as the CI gate (watch is prototype, no API layer, no tsserver-plugin support → would drop `@effect/language-service`). `@effect/tsgo` is alpha. `typecheck:fast` stays an optional convenience only; revisit at TS7 GA.
