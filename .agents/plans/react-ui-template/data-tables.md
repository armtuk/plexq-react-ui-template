---
id: RUT-91
title: Data Tables — Client & Server Pagination
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: Data Tables — Client & Server Pagination

## Definition

### User story
As a user browsing datasets (and a developer copying the pattern)
I want searchable, filterable, sortable, paginated tables — one handling data fully in the browser, one driven by server-side pagination
So that both canonical table architectures are demonstrated with URL-addressable state.

### Acceptance criteria
- Two gated pages on TanStack Table v8: **client-mode** (full dataset loaded once; filter/sort/paginate in browser) and **server-mode** (page/filter/sort executed by the mock API; `keepPreviousData`-style smooth transitions, total counts from the server envelope).
- All table state (search text, filters, sort, page index/size) lives in URL search params via `validateSearch` + **Effect Schema** (`Schema.standardSchemaV1`) with `Schema.optionalWith(…, { default })` fallbacks (the v3 equivalent of Zod's `.catch()`) and `NumberFromString`/`Literal` codecs so the URL stays string-typed while the route reads decoded values (per ADR 0001); deep links restore exact state; back/forward navigate state history; defaults stripped from the URL.
- Server-mode loader uses `loaderDeps` + `ensureQueryData` so route data is preloaded before render and refetched on param change; no fetch waterfalls (verified via a test asserting single request per param change).
- Toolbar composed per react.md's table example: slot-based `TableToolbar`, debounced controlled search (`useDebouncedValue`), column visibility toggle (`meta.label` fallback chain), CSV export taking row/column slices; localized headers defined in-component.
- Loading skeleton on first load, empty state with reset-filters action, error state with retry (MSW scenarios for each, each tested).
- A11y: proper table semantics, sort buttons with `aria-sort`, pagination as labeled nav, row count announced via live region on change; axe-clean.
- Tests: browser-mode behavior tests (search narrows rows, sort toggles, pagination bounds, URL round-trip via memory router), E2E deep-link test, sad-path tests for 500/empty.

### Notes / Open questions
- Dataset: one domain entity (e.g. members/users) served by @mswjs/data from RUT-87; both pages share the entity to highlight the architectural difference, not data difference.
- Row click navigates to the RUT-92 detail page (link wired here, target page may land later).
- Column set should include enough types (text, enum badge, date, number) to make sorting/filtering meaningful.
