---
id: RUT-94
title: Visualizations & Dashboard
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-10
---

# Story: Visualizations & Dashboard

## Definition

### User story
As a user reviewing data visually
I want a line-chart page, a flow-diagram page, and a dashboard landing that ties the app together
So that the template demonstrates accessible charting, node-graph UIs, and the canonical post-login home.

### Acceptance criteria
- **Line chart page** (gated): shadcn/ui charts on Recharts v3, time-series line chart with `accessibilityLayer` (keyboard navigation works), CSS-variable theming, localized axis/series labels and tooltip, responsive; a data-table fallback (toggle or adjacent) provides non-visual access to the series.
- **Flow diagram page** (gated): @xyflow/react v12 with custom nodes built from our ui primitives, dagre auto-layout, tab/arrow-key node navigation, localized `ariaLabelConfig`, fit-view controls, a textual summary of the graph for screen readers.
- **Dashboard home** (gated, replaces RUT-88 stub): stat cards + compact chart + recent-items list demonstrating loading skeletons and empty states per card (independent Query states), each card linking into its full page.
- All three loader-fed via `ensureQueryData`; MSW scenarios for slow (skeletons visible) / empty / error per surface, each tested.
- Tests: browser-mode behavior tests (chart keyboard focus + fallback table parity with series data; flow node selection/navigation; dashboard card states), axe-clean on all three; E2E smoke covering dashboard → drill-in navigation.
- Failure modes: chart with empty series renders an empty state (not a broken axis); flow diagram with cyclic/disconnected data still lays out (dagre fallback handling); a single failing card never blanks the dashboard (per-card error boundaries).

### Notes / Open questions
- Recharts v3 differs from most online v2 examples (breaking changes) — follow the migration wiki, not blog posts.
- React Flow node *content* a11y is our responsibility — each custom node carries a descriptive `aria-label`.
- Dashboard is intentionally last of the page trio here so it can link to real pages (tables/detail/chart) already built.
