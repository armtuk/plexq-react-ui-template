# src/i18n/ — typed, pre-initialized i18next

i18next 26 + react-i18next 17, initialized **before** `root.render` (main.tsx awaits
`i18nReady` alongside the mock worker) so no Suspense flicker ever appears. Two locales
ship (`en`, `fr`); `en/common` is bundled, everything else loads lazily through
`i18next-resources-to-backend` + Vite dynamic imports.

## Typed keys — selector API only

`i18next.d.ts` registers the `en` JSON files via `CustomTypeOptions` with
`enableSelector: "optimize"`. In this mode (verified against i18next 26.3.1) **string
keys do not compile** — all lookups use the selector form, which is fully type-checked
and tree-shakeable:

```tsx
const { t } = useTranslation()
t(($) => $.nav.dashboard)                                  // ✅ typed
t(($) => $.errors.notFound.bodyWithPath, { path })         // ✅ interpolation
t("nav.dashboard")                                         // ❌ does not compile
```

Components that consume a non-default namespace pass it to the hook and the selector
sees that namespace's shape: `useTranslation("legal")` → `t(($) => $.about.title)`.

Because selectors are typed against the `en` files, `en` is the schema: every locale
must mirror its key structure exactly.

## Add a namespace (recipe)

1. Create `locales/en/<ns>.json` and `locales/fr/<ns>.json` with identical key trees.
2. Register its type in `i18next.d.ts`: `<ns>: typeof import("./locales/en/<ns>.json")`.
3. Load it in the route loader so it is ready before render (no flash):

   ```tsx
   export const Route = createFileRoute("/example")({
     loader: async () => i18n.loadNamespaces("<ns>"),
     component: ExamplePage,
   })
   ```

Only `en/common` goes in the `resources` init option — `partialBundledLanguages: true`
makes i18next consult the backend for everything else; without it the backend is never
asked and lazy loading silently breaks.

## Language persistence flow

The Zustand prefs store (`~/stores/prefs.ts`) is the source of truth — there is no
browser language detector:

1. Boot: `init({ lng: readPersistedLanguage() })` reads the persisted store value.
2. Switch: the header `LanguageSwitcher` calls `prefs.setLanguage(lng)` (persistence)
   **and** `i18n.changeLanguage(lng)` (live chrome update).
3. `<html lang>`/`dir` stay in sync via the `languageChanged` listener registered by
   `syncDocumentLanguage` — shared with the test instance so the behavior is under test.

i18n imports the store, never the reverse (no cycle).

## Placement rules (react.md)

Presentational primitives (`src/components/ui/*`) never call `t()` — text arrives as
`children`/props. Feature chrome (shell, error pages, routes) owns its namespaced keys.
