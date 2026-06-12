---
id: RUT-95
title: Client Settings Editor
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-10
updated: 2026-06-11
---

# Story: Client Settings Editor

## Definition

### User story
As an admin configuring a client/org
I want a settings page that renders a three-level nested settings document as a structured, validated form — with a raw JSON view of the same state
So that complex configuration is editable safely, and the template demonstrates schema-driven form generation done right.

### Acceptance criteria
- Admin-role-gated route (exercises the RUT-89 RBAC layout); non-admins get the 403 page.
- One **Effect Schema** definition (`effect/Schema`, v3 stable — per ADR 0001) is the single source of truth: it derives the TypeScript type (`typeof S.Type`), the form rendering, bidirectional validation (decode + encode), and the raw-JSON view's live checking. Three nesting levels with mixed property types (booleans, strings, enums, numbers, dates, a string-record map, an array of objects). Field metadata (label, description, widget hint) is carried as **typed schema annotations**, not a side table.
- Recursive schema-introspection renderer — adapted from matchfit-ui's `RenderKey` concept but rebuilt: controlled TanStack Form fields (no FormData round-trip), widget dispatch from the **schema shape + typed annotations only** (read off the `SchemaAST` via `getAnnotation`/`getTitleAnnotation`; no field-name heuristics), Base UI `Field` wiring (label/description/error, aria-invalid/aria-describedby), styling composed without prop-drilled class bags. (Mechanism validated in `spikes/effect-schema-foundation/`.)
- UX: level 1 as tabs/sections, level 2 as accordion groups, level 3 as field rows with per-setting description text; dirty tracking with sticky save bar (save + reset); unsaved-changes navigation guard.
- Raw JSON tab: CodeMirror 6 editing the same state; live schema validation (inline diagnostics driven by `JSONSchema.make(schema)` + `codemirror-json-schema`); valid JSON applies to the form state, invalid JSON blocks apply with readable errors; form ↔ JSON stay consistent both directions (tested).
- Save via mutation with immediate `invalidateQueries` on success (not deferred behind a dialog — fixes the matchfit bug); MSW 500 → toast, edits preserved; field-level server validation errors map onto the matching fields.
- Tests: browser-mode tests for renderer dispatch (each schema type → right widget), nested error display, JSON↔form round-trip, dirty/save/sad paths; axe-clean on both tabs; matchfit's catalogued bugs each have a regression-style proof (controlled values reflect external reset; no silent decode-error swallowing — `ParseError`/`SchemaIssue` is surfaced to the UI, never console-only).
- Failure modes: schema-invalid stored settings from the server render the form with inline errors rather than crashing; unknown extra keys in the document are surfaced, not silently dropped (policy documented).

### Notes / Open questions
- matchfit analysis (2026-06-10, session) catalogued what NOT to carry over: uncontrolled FormData + dot-path suffix hacks, name-based widget heuristics, console-only decode errors, invalidation deferred to modal close, prop-drilled `classes`. Keep: schema-as-source-of-truth, recursive renderer, route-level role gating, blocking success/error feedback. (matchfit's source uses Zod; we port the renderer to Effect Schema AST introspection per ADR 0001.)
- Schema lib = **Effect Schema v3 stable** (ADR 0001). Dispatch reads the `SchemaAST` (`getAnnotation` for the typed widget annotation, `getTitleAnnotation`/`getDescriptionAnnotation`); `JSONSchema.make` feeds the CodeMirror diagnostics — both proven in `spikes/effect-schema-foundation/`. **v3-vs-v4 gate lives here:** v3 annotation introspection works but is clunkier than v4's `annotateKey`/`resolveAnnotationsKey`; if it proves too painful for this renderer, that's the trigger to flip ADR 0001 to v4 beta. Keep annotation/branding behind `src/lib/schema.ts` (from RUT-86) so the flip is localized.
- Use `Schema.optionalWith` (not `Schema.optional`) for optional settings fields so TanStack Form's Standard-Schema validator typechecks (TanStack/form#1735).
- The record-map (`blurbs`-like) gets a key/value row editor; the object array gets a structured list — not anonymous recursive numbered sections.
