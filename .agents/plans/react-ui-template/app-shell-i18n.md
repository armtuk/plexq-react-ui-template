---
id: RUT-88
title: App Shell, i18n & Error Surfaces
type: story
status: Implementation Adjustment
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: App Shell, i18n & Error Surfaces

## Definition

### User story
As a user of any page in the app
I want consistent navigation, localized text, and graceful loading/error surfaces everywhere
So that the app feels coherent and failures are informative rather than broken.

### Acceptance criteria
- TanStack Router file-based routing with `__root.tsx` providing: router context (queryClient), `defaultPendingComponent` (skeleton, `pendingMinMs` tuned — no flash), `defaultErrorComponent` (styled, localized, retry + reload actions, collapsible detail), `$.tsx` 404 catch-all, and a 403 page component.
- App shell: header with logo + product name, two-level navigation (top-level sections containing sub-items — shadcn sidebar pattern with collapsible groups), responsive collapse, current-route highlighting at both levels, skip-to-content link, landmarks (`banner`/`navigation`/`main`).
- Public pages (about, privacy) render outside any auth gate with the same shell.
- i18next bootstrap: pre-initialized before `root.render` (no Suspense flicker), typed keys (`i18next.d.ts` CustomTypeOptions + `enableSelector:'optimize'`), namespace lazy-loading via `i18next-resources-to-backend` + dynamic imports, two locales shipped (en + one more) to prove switching.
- Language switcher in header updates all chrome live; persisted in the Zustand prefs store (versioned localStorage key); `<html lang>` kept in sync.
- Zustand v5 store: session placeholder + UI prefs (sidebar collapsed, language); explicit selectors; no server state in the store.
- Toast system (sonner or shadcn equivalent) mounted at root with a demo trigger; toasts are announced politely to screen readers and localized.
- Dashboard route exists as a stub landing page (filled in RUT-94).
- Failure modes: unknown URL → localized 404 with nav home; thrown loader error → error component (not blank); pending states never flash (<150ms loads show no skeleton).
- Tests: browser-mode component tests for nav (keyboard traversal, two-level expansion, aria-current), error/404 components, language switch; axe audit on shell, about, privacy, 404.

### Notes / Open questions
- All shell strings (incl. aria-labels) through typed `t()`; primitives stay string-agnostic per react.md.
- Per react.md: presentational primitives never call `t()`; feature chrome owns namespaced keys.
- Second locale: pseudo-locale vs real language (decide at /plan-story; pseudo-locale catches hardcoded strings better).

### Decisions settled at /plan-story (2026-06-11)
- **Second locale = French** (user-decided): real `fr` translation files, no pseudo-locale tooling (`i18next-pseudo` is dead — last release 2021; a postProcessor was offered and declined).
- **Toasts = sonner** (v2, via `shadcn add sonner`): the legacy shadcn toast is deprecated; Base UI's own Toast has no official shadcn registry wrapper. Sonner hardcodes `aria-live="polite"` for all toasts — matches the AC.
- **Sidebar state lives in Zustand, provider controlled** (`open`/`onOpenChange`): sidesteps shadcn's broken cookie persistence (shadcn-ui/ui#8176).
- **Pending tuning**: `defaultPendingMs: 150`, `defaultPendingMinMs: 300` — loads <150 ms never show the skeleton; a shown skeleton stays ≥300 ms (no skeleton flash either way).
- **404**: AC's `$.tsx` splat route (names the unmatched path via `_splat`) PLUS `notFoundMode: 'root'` + `notFoundComponent` for programmatic `notFound()`.
- **Nav structure**: top-level Dashboard item + one collapsible "Company" section (About, Privacy) — proves two-level nav with routes that exist; later page stories append their sections.
- **Router devtools** included (lazy, dev-only, `@tanstack/react-router-devtools`).

## Plan

> Builds on RUT-86 (toolchain) and RUT-87 (test harness + mock API, commit `948d43d`).
> This story adds the i18n bootstrap, the shell (header + two-level sidebar), router
> pending/error/404/403 surfaces, the prefs store, and toasts — every surface tested in
> browser mode with axe. Versions verified 2026-06-11 by 3 Sonnet research agents.

### Architectural constraints — VERIFY BEFORE WRITING ANY TASK
(from `.agents/general.md`, `.agents/frameworks/react/react.md`, `.agents/languages/typescript/*`, `.agents/formatting.md`)
- **No raw inline `useEffect`** — `<html lang>`/`dir` sync is an `i18next.on("languageChanged")` listener at module scope in `src/i18n/index.ts` (singleton init = module scope, react.md:61); language switching happens in event handlers; nothing in this story justifies an effect. (`react.md:42-48`)
- **Primitives string-agnostic / chrome owns keys** — `src/components/ui/*` never calls `t()`; shell components (`app-sidebar`, `header`, error pages) call `useTranslation()` with namespaced keys. (`react.md:140-145`)
- **Slot composition, no prop bags** — header/shell compose via `children`; nav is data (`navSections` const) rendered by one component, not a component per item. (`react.md:100-161`)
- **Branch selection via Record** — locale display names, any per-status visuals: `Record<K, V>` lookups, never if/else chains; no enums (object-literal consts). (`typescript.md:15,105-157`)
- **TS conventions** — no semicolons, `.ts`/`.tsx` extensions on relative imports, explicit return types, `~/*` alias. (`typescript.md:7-13,28-31`)
- **Functional/pure** — nav active-state derivation and prefs `migrate` are exported pure functions, unit-testable. (`general.md:15-17`)
- **Tests** — behavior-descriptive `describe`/`it`, happy + sad paths, role-first selectors per `src/test/README.md`; import `test` from `~/test/fixtures.browser.ts`. (`tests.md`, `src/test/README.md`)
- **NEVER stage** `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `NOW.md`.

### Files to read — READ THESE BEFORE IMPLEMENTING
- `src/routes/__root.tsx` — Why: the stub root layout + error component this story replaces.
- `src/main.tsx` — Why: async bootstrap (mocking gate) this story extends with `i18nReady`; router creation moves out to `src/router.tsx`.
- `src/routes/index.tsx`, `src/routes/index.test.tsx`, `e2e/smoke.spec.ts` — Why: assert the old placeholder heading; all three must be updated for the shell.
- `src/test/render.tsx` + `src/test/i18n.ts` — Why: provider wiring stays; the cimode init is replaced with real `en` resources (RUT-87 designed it for exactly this swap).
- `src/components/ui/button.tsx` + `src/components/ui/README.md` — Why: Base UI conventions (data-slot, `render` prop — NO `asChild`, no forwardRef) every generated component follows.
- `components.json`, `src/styles.css` — Why: shadcn base-mira config; sidebar theme tokens already present.
- `.agents/code-examples/typescript/src/react/table-example.tsx` — Why: authoritative composition patterns (variants, slots, t() placement).
- `.claude/cache/research.md` § i18n — Why: the i18next-stack decision of record.

### Files to create / change
- **i18n:** `src/i18n/index.ts` (init + languageChanged listener), `src/i18n/i18next.d.ts` (CustomTypeOptions), `src/i18n/locales/{en,fr}/{common,legal}.json`, `src/i18n/README.md`
- **Store:** `src/stores/prefs.ts` (+ exported pure `migratePrefs`), `src/stores/prefs.logic.test.ts`
- **Shell:** `src/components/shell/{app-sidebar.tsx,header.tsx,language-switcher.tsx,nav.ts}`, generated `src/components/ui/{sidebar,sheet,collapsible,tooltip,skeleton,sonner,dropdown-menu,input}.tsx`, `src/hooks/use-mobile.ts` (generated)
- **Router surfaces:** `src/router.tsx` (extracted createRouter + pending/error/notFound config), `src/components/errors/{error-page.tsx,not-found-page.tsx,forbidden-page.tsx}`, `src/routes/{$.tsx,forbidden.tsx,about.tsx,privacy.tsx}`
- **Updates:** `src/routes/__root.tsx` (shell layout + notFoundComponent + devtools), `src/main.tsx`, `src/routes/index.tsx` (dashboard stub + toast demo), `src/test/i18n.ts` (real resources), `src/routes/index.test.tsx`, `e2e/smoke.spec.ts`, `package.json`
- **Tests:** `src/components/shell/app-sidebar.test.tsx`, `src/components/errors/error-page.test.tsx`, `src/routes/not-found.test.tsx`, `src/components/shell/language-switcher.test.tsx`

### Relevant documentation
- [i18next TypeScript](https://www.i18next.com/overview/typescript) — Why: `CustomTypeOptions` shape + `enableSelector: "optimize"` (still defaults false in 26.3.1 — set explicitly).
- [i18next add-or-load-translations](https://www.i18next.com/how-to/add-or-load-translations) — Why: `partialBundledLanguages: true` is REQUIRED for bundled-en/common + lazy-rest; without it the backend is never consulted.
- [i18next-resources-to-backend](https://github.com/i18next/i18next-resources-to-backend) — Why: v1.2.1, Vite dynamic-import factory (template literal needs the static `./locales/` prefix).
- [i18next migration guide](https://www.i18next.com/misc/migration-guide) — Why: v26 removed `initImmediate` (use `initAsync`) — most blog snippets are stale.
- [TanStack Router RouterOptions](https://tanstack.com/router/latest/docs/framework/react/api/router/RouterOptionsType) — Why: `defaultPendingComponent/Ms/MinMs`, `defaultErrorComponent`, `notFoundMode`, `defaultNotFoundComponent` exact names.
- [TanStack Router not-found guide](https://tanstack.com/router/latest/docs/framework/react/guide/not-found-errors) — Why: splat `$.tsx` vs `notFound()`; `notFoundRoute` is deprecated.
- [TanStack Router error handling](https://tanstack.com/router/latest/docs/framework/react/guide/error-handling) — Why: `ErrorComponentProps { error, reset, info? }`; retry = `router.invalidate()` THEN `reset()` (reset alone re-renders stale data).
- [shadcn sidebar (Base UI)](https://ui.shadcn.com/docs/components/base/sidebar) — Why: full sub-component list; CLI auto-selects the Base UI variant from `components.json`.
- [Zustand persist](https://zustand.docs.pmnd.rs/middlewares/persist) + [v5 migration](https://zustand.docs.pmnd.rs/migrations/migrating-to-v5) — Why: `version`/`migrate`/`partialize`; multi-field selectors REQUIRE `useShallow` in v5 (infinite-loop otherwise).
- [sonner](https://sonner.emilkowal.ski/) — Why: `toastOptions.closeButtonAriaLabel` + `containerAriaLabel` for localization; v2.0.x.

### Patterns to follow
- **i18n bootstrap** — `src/i18n/index.ts`: `i18next.use(initReactI18next).use(resourcesToBackend((lng, ns) => import(`./locales/${lng}/${ns}.json`))).init({ lng: readPersistedLanguage(), fallbackLng: "en", defaultNS: "common", ns: ["common"], resources: { en: { common } }, partialBundledLanguages: true, interpolation: { escapeValue: false } })`; export `const i18nReady = …init(…)` (init returns a promise — never call init twice) and `defaultNS`/`resources` for the d.ts. `i18next.on("languageChanged", (lng) => { document.documentElement.lang = lng; document.documentElement.dir = i18next.dir(lng) })` at module scope.
- **Typed keys** — `src/i18n/i18next.d.ts`: `declare module "i18next" { interface CustomTypeOptions { defaultNS: "common"; resources: { common: typeof import("./locales/en/common.json"); legal: typeof import("./locales/en/legal.json") }; enableSelector: "optimize" } }`. Both `t("nav.dashboard")` and `t($ => $.nav.dashboard)` are then typed.
- **Initial language** — prefs store is the source of truth (no languagedetector dep): `readPersistedLanguage()` reads the Zustand store's persisted state; switcher handler calls `prefs.setLanguage(lng)` + `i18n.changeLanguage(lng)`. i18n imports the store, never the reverse (no cycle).
- **Lazy namespace in the route loader** — about/privacy: `loader: () => i18next.loadNamespaces("legal")` — namespace ready before render (auth → data → render structural; no Suspense flash), demonstrating `resourcesToBackend`.
- **main.tsx bootstrap** — `void Promise.all([i18nReady, enableMocking()]).then(renderApp)`; router creation moves to `src/router.tsx` (Register interface moves with it).
- **Controlled sidebar** — `<SidebarProvider open={sidebarOpen} onOpenChange={setSidebarOpen}>` from prefs store (bypasses cookie bug); `useShallow` for multi-field selects.
- **Two-level nav** — `navSections` const in `nav.ts`: `{ key, icon, items: [{ key, to }] }[]`; rendered as `Collapsible className="group/collapsible"` wrapping `SidebarMenuItem`; sub-items `SidebarMenuSubButton render={<Link to=… />}` — **Base UI uses `render`, not `asChild`**. TanStack `Link` adds `aria-current="page"` + `data-status="active"` automatically on exact match; parent section active state derives from `useRouterState` via a pure `isSectionActive(pathname, section)` helper.
- **Landmarks** — skip link (`sr-only focus:not-sr-only …`, first focusable, target `#main-content`) → `Sidebar` renders `<aside>` so wrap menus in `<nav aria-label={t("nav.main")}>` inside `SidebarContent` → `<header>` INSIDE `SidebarInset` (shadcn-ui/ui#5629) → `<main id="main-content">` wraps the Outlet.
- **Error page retry** — `const router = useRouter(); onClick={() => { router.invalidate(); reset() }}`; reload = `window.location.reload()`; detail in native `<details>` (collapsible, no JS).
- **Hugeicons** — `<HugeiconsIcon icon={…} size={16} />` (size prop is px — Tailwind `size-4` cannot override it); chevron rotation via `group-data-[state=open]/collapsible:rotate-180`.
- **Toaster** — mount once in `__root.tsx`: `<Toaster closeButton toastOptions={{ closeButtonAriaLabel: t("toast.close") }} />`; demo trigger on the dashboard stub calls `toast(t("dashboard.toastDemo"))`.

### Codebase irregularities to ignore
- **shadcn docs examples are Radix/lucide-flavored** (`asChild`, `<ChevronDown className="h-4 w-4">`): this repo is Base UI (`render` prop) + hugeicons (`size={16}`). Port every snippet; `asChild` does not exist here.
- **`src/routes/index.test.tsx` and `e2e/smoke.spec.ts` assert the RUT-86 placeholder** (top-level `h1` = app name). They are updated by this story, not patterns to preserve.
- **`src/test/i18n.ts` cimode init is deliberately disposable** — RUT-87 wrote it to be replaced here; keep the provider wiring in `render.tsx` untouched.
- **research.md i18n row mentions `i18next-icu`** — not needed; no ICU requirement in this story.

### Step-by-step tasks

#### ADD dependencies + shadcn components
- **IMPLEMENT**: `pnpm add i18next-resources-to-backend@^1.2.1`; `pnpm dlx shadcn@latest add sidebar sonner dropdown-menu` (pulls sheet/collapsible/tooltip/skeleton/input + `src/hooks/use-mobile.ts` + `sonner` pkg automatically; CLI picks Base UI variants from components.json).
- **GOTCHA**: NO `i18next-browser-languagedetector` (store is the language source of truth); NO `i18next-pseudo` (dead). Review generated files for the data-slot/no-forwardRef conventions.
- **VALIDATE**: `test -f src/components/ui/sidebar.tsx && test -f src/components/ui/sonner.tsx && pnpm lint && pnpm typecheck`

#### CREATE src/stores/prefs.ts + prefs.logic.test.ts
- **IMPLEMENT**: `create<PrefsStore>()(persist(…))` — state: `language: "en" | "fr"`, `sidebarOpen: boolean`, `session: null` placeholder; actions `setLanguage`, `setSidebarOpen`; options `{ name: "plexq:prefs", version: 1, storage: createJSONStorage(() => localStorage), partialize: ({ language, sidebarOpen }) => ({ language, sidebarOpen }), migrate: migratePrefs }`. Export `migratePrefs(persisted, fromVersion)` as a pure named function and `locales = { en: "English", fr: "Français" } as const`.
- **GOTCHA**: session NEVER persisted (partialize); v5: multi-field selectors need `useShallow`.
- **VALIDATE**: `pnpm test:unit` (migrate happy + unknown-version pass-through; partialize excludes session)

#### CREATE src/i18n/ (index.ts, i18next.d.ts, locales)
- **IMPLEMENT**: per *Patterns to follow*. Locales: `common.json` (app name, nav.*, errors.* incl. 404/403/error-page strings + retry/reload, toast.*, language.*, skipToContent, dashboard.*) and `legal.json` (about.*, privacy.* headings/bodies) — full en + fr translations.
- **GOTCHA**: v26 uses `initAsync` (NOT `initImmediate`); `partialBundledLanguages: true` mandatory; only `en/common` goes in `resources` — fr/* and legal load lazily.
- **VALIDATE**: `pnpm typecheck` (then prove typing: a bogus `t("nav.nope")` fails to compile — try once, remove)

#### UPDATE src/main.tsx + CREATE src/router.tsx
- **IMPLEMENT**: `router.tsx` exports `createAppRouter()`/`router` with existing options + `defaultPendingComponent` (skeleton page using ui/skeleton), `defaultPendingMs: 150`, `defaultPendingMinMs: 300`, `defaultErrorComponent: ErrorPage`, `notFoundMode: "root"`, `defaultNotFoundComponent: NotFoundPage`; move the `Register` declaration here. main.tsx: import router, `void Promise.all([i18nReady, enableMocking()]).then(renderApp)`.
- **GOTCHA**: pendingMs/MinMs do nothing without a pending component; env side-effect import stays first.
- **VALIDATE**: `pnpm typecheck && pnpm build`

#### CREATE src/components/errors/{error-page,not-found-page,forbidden-page}.tsx
- **IMPLEMENT**: `ErrorPage({ error, reset }: ErrorComponentProps)` — localized title/body, Retry (`router.invalidate()` then `reset()`), Reload, `<details>` with `error.message`/stack. `NotFoundPage({ path? })` — localized 404, Link home. `ForbiddenPage` — localized 403, Link home. All role-correct (`main`-level heading h1, buttons by role).
- **PATTERN**: feature chrome calls `useTranslation()`; buttons are ui/Button.
- **VALIDATE**: `pnpm typecheck && pnpm lint`

#### CREATE src/components/shell/ (nav.ts, app-sidebar.tsx, header.tsx, language-switcher.tsx)
- **IMPLEMENT**: per *Patterns to follow*. `nav.ts`: `navSections` (Dashboard top-level; "Company" collapsible → About, Privacy) + pure `isSectionActive`. `header.tsx`: `SidebarTrigger` (localized `aria-label`), product name, slot for actions, `LanguageSwitcher` (DropdownMenu listing `locales`, check on `i18n.resolvedLanguage`, handler sets store + `changeLanguage`).
- **GOTCHA**: shadcn-ui/ui#9277 — `tooltip` prop on `SidebarMenuButton` silently drops `render`; do not combine. ui/#9668 collapsed-icon padding — shell uses default expanded/offcanvas, note only.
- **VALIDATE**: `pnpm typecheck && pnpm lint`

#### UPDATE src/routes/__root.tsx (shell layout)
- **IMPLEMENT**: RootLayout = skip link → `SidebarProvider` (controlled from prefs) → `AppSidebar` → `SidebarInset` → `<header>` → `<main id="main-content">` `<Outlet />`; `notFoundComponent: NotFoundPage`; `<Toaster …/>` mounted once; lazy dev-only `TanStackRouterDevtools` (`import.meta.env.PROD ? () => null : lazy(…)`) in `<Suspense>`.
- **VALIDATE**: `pnpm typecheck && pnpm dev` boots with shell (manual L4)

#### CREATE routes: $.tsx, forbidden.tsx, about.tsx, privacy.tsx; UPDATE index.tsx
- **IMPLEMENT**: `$.tsx` → `NotFoundPage path={params._splat}`. `forbidden.tsx` → ForbiddenPage at `/forbidden`. `about.tsx`/`privacy.tsx`: `loader: () => i18n.loadNamespaces("legal")`, localized content via `useTranslation("legal")`. `index.tsx` → dashboard stub: localized h1 + toast demo Button.
- **VALIDATE**: `pnpm typecheck && pnpm lint` (routeTree.gen regenerates via dev/build)

#### UPDATE src/test/i18n.ts + dependent tests
- **IMPLEMENT**: test instance: `createInstance()` + sync init with REAL `en` resources (static import of all four JSON files; en + fr both registered so the switch test works); drop cimode. UPDATE `src/routes/index.test.tsx` (dashboard heading via real string, toast demo fires) and `e2e/smoke.spec.ts` (title, dashboard h1, sidebar nav visible, axe).
- **GOTCHA**: keep `I18nextProvider` wiring in render.tsx untouched; CustomTypeOptions applies globally — test keys are typed too.
- **VALIDATE**: `pnpm test`

#### CREATE shell/error/language browser tests
- **IMPLEMENT**: `app-sidebar.test.tsx` — landmarks (banner/navigation/main), skip link first-focus, two-level expand/collapse via keyboard, `aria-current="page"` on active sub-item + parent section highlighted (`renderRoute("/about")`), axe on shell. `error-page.test.tsx` — render with thrown error: retry button invalidates+resets (spies), details collapsible, axe. `not-found.test.tsx` — `renderRoute("/nope")` shows localized 404 + home link, axe; about + privacy render localized + axe. `language-switcher.test.tsx` — switch en→fr updates chrome text live and `document.documentElement.lang === "fr"`.
- **GOTCHA**: import `test` from `~/test/fixtures.browser.ts`; role-first selectors; async `render`.
- **VALIDATE**: `pnpm test:component`

#### UPDATE docs
- **IMPLEMENT**: `src/i18n/README.md` — typed-keys setup, add-a-namespace recipe (json → d.ts entry → loadNamespaces in loader), language persistence flow. Touch `src/test/README.md` i18n paragraph (test instance now real-en).
- **VALIDATE**: `test -f src/i18n/README.md`

### Testing strategy
- **Unit (node)**: `migratePrefs` (v0→v1 + unknown version), `isSectionActive` (exact child, nested child, non-member path).
- **Component (browser)**: shell landmarks + keyboard nav + two-level aria-current; error page retry semantics (invalidate+reset, not reset alone); 404 via real bad URL through the router; live language switch incl. `<html lang>`; axe zero-violations on shell, about, privacy, 404, error page.
- **E2E**: updated smoke — boots shell, dashboard h1, full-page axe.
- **Edge cases**: <150 ms loads show no skeleton (pendingMs config asserted by reading router options in unit test or accepted as config review); unknown URL deep path (`/a/b/c`) still 404s; language switch persists across reload (covered by store unit + manual L4); toast announced politely (sonner section role + polite live region asserted in dashboard test).

### Validation commands
- **L1 — style**: `pnpm lint`
- **L2 — typecheck**: `pnpm typecheck`
- **L3 — tests**: `pnpm test` ; `pnpm e2e`
- **L4 — build/manual**: `pnpm build` ; `pnpm dev` → shell renders; switch language (chrome + `<html lang>` flip, persists on reload); visit `/nope` (localized 404), `/forbidden`, `/about` (lazy `legal` ns network request visible); toast demo announces; `git check-ignore .claude CLAUDE.md .agents AGENTS.md NOW.md`

### Verified versions (research 2026-06-11, 3 Sonnet agents)
`i18next@26.3.1` / `react-i18next@17.0.8` (installed; selector typing via `enableSelector:"optimize"`, still off by default) · `i18next-resources-to-backend@1.2.1` · sonner v2.0.x · shadcn CLI ≥4.11 auto-selects Base UI variants (Feb 2026 blocks update) · `@tanstack/react-router-devtools` (lazy dev-only) · Zustand v5 persist (`version`/`migrate`/`partialize`; `useShallow` mandatory for object selectors). Gotchas of record: ui#8176 (sidebar cookie ignored — use controlled), ui#9277 (tooltip+render clobber), ui#9668 (collapsed icon padding), v26 `initAsync`, `partialBundledLanguages` required, TanStack Link auto-`aria-current`, `notFoundRoute` deprecated.
