---
id: RUT-93
title: Drag-and-Drop List Ordering
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-10
---

# Story: Drag-and-Drop List Ordering

## Definition

### User story
As a user organizing an ordered list
I want to reorder items by dragging, by keyboard, or via screen reader with spoken feedback
So that ordering is accessible to everyone and the template shows a11y-first DnD done right.

### Acceptance criteria
- Gated list page using @dnd-kit/core 6.x + sortable preset: pointer drag, touch drag, and full keyboard reordering (Space/Enter pick up, arrows move, Esc cancel).
- Screen-reader announcements (`announcements` + `screenReaderInstructions`) are human-readable, position-based ("Moved X to position 2 of 5"), and localized through i18next.
- Order persists via mutation with optimistic update; on MSW failure the order rolls back visibly with an error toast (tested).
- Loader-fed initial order; loading skeleton and empty state present.
- Visual affordances: drag handle with `aria-label`, drop indicator, dragging-item styling; reduced-motion respected.
- Tests: browser-mode keyboard-reorder behavior test (the canonical a11y proof), optimistic rollback test, axe-clean; E2E pointer drag via Playwright `dragTo`.
- Failure modes: persistence 500 → rollback + toast; concurrent stale order (MSW conflict scenario) → refetch and informative toast.

### Notes / Open questions
- Stay on @dnd-kit/core 6.x; the v0.x `@dnd-kit/react` rewrite is pre-stable — Renovate ignore rule from RUT-86 applies.
- Item domain: e.g. user-defined pipeline stages or favorite links — pick something that makes order semantically meaningful; decide at /plan-story.
