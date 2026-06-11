# src/features/

Feature modules, one directory per domain (bulletproof-react pattern):

```text
features/<domain>/
  api/         queryOptions + request effects for this domain
  components/  components used only by this feature
  hooks/       named hooks owned by this feature
  types/       Effect Schemas + derived types for this domain
```

Rules of the road:

- A feature may import from `~/components/ui`, `~/lib`, and `~/config` — never from
  another feature's internals. Cross-feature needs go through a shared module or get
  lifted to `src/components`.
- Route files in `src/routes/` stay thin: they wire loaders and compose feature
  components; page logic lives here.

Currently empty — the first feature modules land with the data-tables and auth stories.
