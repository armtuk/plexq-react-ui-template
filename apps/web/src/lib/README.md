# src/lib/

App-wide plumbing with no domain knowledge:

- `cn.ts` — `twMerge(clsx(...))`; every styled component composes classes through it.
- `schema.ts` — the **single chokepoint** for Effect Schema branding/annotation helpers
  (`makeEntityId`, `field`). A future Schema v3 → v4 migration touches only this file
  (ADR 0001).
- `runtime.ts` — the app `ManagedRuntime` providing `FetchHttpClient`, the `runEffect`
  bridge TanStack Query uses as `queryFn`/`mutationFn`, and the typed `ApiError` channel
  (ADR 0002).

If a module here starts knowing about a domain entity, it belongs in
`src/features/<domain>/` instead.
