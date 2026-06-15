---
id: SYN-135
title: "Client replica sync library — reusable partial-replica store + changefeed apply"
type: story
status: In Planning
parent: ./feature.md
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recHUN95gFvYL7ewY
created: 2026-06-14
updated: 2026-06-14
---

# Story: Client Replica Sync Library

## Definition

### User story
As a front-end developer on any project
I want a drop-in sync library that maintains a partial replica of the domain from a server changefeed
So that my components read live, converging aggregate data without me re-implementing cursors, apply logic, and reconciliation per project

### Acceptance criteria
- A reusable, project-agnostic library exposing:
  - **bootstrap** of a subscribed slice (initial snapshot + starting cursor),
  - **slice subscription** API (a view/feature declares which aggregate roots it is a destination for),
  - **idempotent, version-keyed apply** of sync blocks `{ cursor, changes[] }` (last-writer-by-version-wins; re-applying a change is a no-op),
  - **soft-delete pruning** (a change with the deleted indicator removes the entry),
  - **cursor management** (persisted across reloads; presented on reconnect),
  - **reconciliation** backstop (re-snapshot subscribed slices, prune anything absent),
  - a **component read API** (hook-based) returning the current replica state for a slice/aggregate.
- **Transport-agnostic**: consumes the back-end's response-embedded sync block and a websocket push channel behind one interface, against the SYN-133 protocol contract.
- Works without a live server in tests (mockable transport feeding synthetic sync blocks).
- Failure modes: a duplicated change is a no-op; a missing change is healed by reconciliation; a cursor older than the server's retained window triggers re-bootstrap, not an error; an unsubscribed slice is never stored.

### Notes / Open questions
- Depends on **SYN-133** (the wire protocol it implements) — and conceptually on **SYN-131** (the apply/consistency model). Can be built/tested against a mocked protocol before the live back-end exists.
- Open: packaging boundary — a standalone workspace package vs an in-template module extracted later; decide at `/plan-story` (avoid premature extraction).
- Open: state container — integrate with the template's existing data-fetching layer (TanStack Query) as the cache substrate, or a purpose-built normalized store; decide at `/plan-story`.
- Open: read-API ergonomics (hooks shape, selector granularity) — align with the template's React conventions (`react.md`).
- Keep the reusable core free of template-specific assumptions; the worked wiring is SYN-136.

<!-- ## Plan is filled in later by /plan-story when this story is about to be worked. -->
