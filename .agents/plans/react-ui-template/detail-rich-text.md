---
id: RUT-92
title: Detail View with Rich-Text Editor
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-10
---

# Story: Detail View with Rich-Text Editor

## Definition

### User story
As a user editing a record's long-form content
I want a detail page with a rich-text editor pane and a markdown view of the same content
So that I can author visually or in source, and the template demonstrates a correct controlled-editor integration.

### Acceptance criteria
- Gated detail route (`/items/$id`-style) preloading the record via loader + `ensureQueryData`; invalid id → localized not-found state within the shell.
- Lexical editor (toolbar built from our own shadcn/Base UI components — no Radix): bold/italic/headings/lists/links/code at minimum, full keyboard operability, localized toolbar labels and announcements.
- Markdown view of the same content: WYSIWYG ↔ markdown source toggle using `@lexical/markdown` transformers; canonical state is the markdown string owned by the page; mode switches use the documented remount-via-`key` pattern (history reset on switch is documented in-page docs); no update loops (OnChange → state, never state → editor except via remount).
- Save via mutation: dirty tracking, save button disabled when clean, optimistic-free save with toast on success, error toast preserving content on MSW 500; navigation-away guard while dirty.
- Round-trip fidelity test: representative markdown (headings, lists, links, code, emphasis) survives WYSIWYG round-trip unchanged (exemplar-fixture-driven).
- Tests: browser-mode tests for editing behavior, mode toggle, dirty/save/sad path; axe-clean in both modes; one E2E edit-and-save journey.
- Failure modes: markdown that exceeds supported transformers degrades gracefully (documented unsupported-syntax policy); save 401 triggers refresh-retry per RUT-89.

### Notes / Open questions
- Editor composition is a teaching highlight: Lexical is headless — the toolbar shows our own primitives composing cleanly (the htmujahid/shadcn-editor repo is a reference, but it's Radix-flavored; translate).
- Decide at /plan-story: side-by-side panes vs tab toggle for WYSIWYG/markdown (side-by-side needs debounced one-way sync rules to avoid loops).
- The record's other fields (title, status) are a small TanStack Form alongside the editor — shows form + editor coexisting.
