---
id: data-sync-engine
title: "Sync Engine — UI as a partial data replica (changefeed sync)"
type: feature
status: In Planning
parent: none
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recHUN95gFvYL7ewY
created: 2026-06-14
updated: 2026-06-14
---

# Feature: Sync Engine — UI as a Partial Data Replica

> **Cross-repo initiative (template-repo mirror).** This `feature.md` is mirrored from
> `soulofyoga/etl/.agents/plans/data-sync-engine/feature.md`. **`plexq-react-ui-template`**
> (this repo) owns the reusable **front-end sync library** and its integration into the
> template build, so any project can adopt it as a dependency. **`soulofyoga/etl`** owns the
> algorithmic design spike and the back-end (change-log outbox, wire protocol, websocket
> transport) — the back-end is the first real server this library is proven against. Both
> repos track to the one Airtable project (SYN, `recHUN95gFvYL7ewY`).

## Definition

### Problem

A React SPA built from this template should not treat server data as a cache it re-fetches on
every view and cannot keep correct (a client can't invalidate-on-mutation because *other*
clients mutate the same data). The mature model is to make the SPA a **partial, lazily-synced
read replica** of the domain: bootstrap a snapshot of the aggregate slices it cares about,
then converge from an authoritative **changefeed** with a cursor. The template should ship
this as a first-class, reusable data layer — not re-derived per project.

The correctness core (defining "what changed since the client's cursor", commit-order vs
command-order, single-store vs distributed multi-back-end sequencing) is resolved in the
back-end repo's design spike; this repo consumes the resulting **wire protocol** and turns it
into an ergonomic client library.

### Goals

- A **reusable front-end sync library**: partial-replica store, idempotent version-keyed
  apply, soft-delete pruning, cursor management, aggregate-slice subscription API, and a
  reconciliation backstop — consumable as a dependency by any project.
- The library is **wired into the template build** as the default data layer, with a worked
  example of a slice/aggregate view backed by the replica (bootstrap → changefeed lifecycle).
- The client never re-fetches a whole aggregate set to render a list it already holds; it
  pulls only changes since its cursor, for only the slices it subscribes to.
- Transport-agnostic client: works over the back-end's response-embedded sync block first,
  and over websocket push when available, behind one API.

### Solution summary

A client **replica store** keyed by aggregate, applied from sync blocks `{ cursor, changes[] }`
delivered by the back-end (response-embedded first, websocket later). Apply is idempotent and
**version-keyed** (last-writer-by-version-wins); soft-deletes prune entries; a periodic
**reconciliation** (re-snapshot subscribed slices, prune absentees) is the correctness
backstop so a missed or duplicated change can never silently corrupt the replica. The library
exposes a **slice-subscription API** (a view declares which aggregate roots it is a
destination for) and a hook-based read API for components. It is packaged so the template — and
any downstream project — depends on it rather than re-implementing it.

### Out of scope

- The back-end (change-log, protocol definition, websocket server) — `soulofyoga/etl`.
- The algorithmic/consistency design — the back-end repo's design spike (SYN-131).
- CRDTs / offline optimistic writes — read replica only; writes go through normal commands.
- Per-field deltas; analytical/warehouse sync.

### Acceptance criteria

- A published/consumable sync library exposing: bootstrap, slice subscription, idempotent
  version-keyed apply, soft-delete pruning, cursor persistence, reconciliation, and a
  component read API; transport-agnostic (HTTP sync block + websocket) behind one interface.
- The template build uses the library as its default data layer, with a demonstrated
  slice/aggregate view that loads via bootstrap and stays current via the changefeed.
- Failure modes: a missed/duplicated change cannot corrupt the replica (idempotent apply +
  reconciliation); a client far behind its cursor re-bootstraps rather than applying an
  unbounded delta; an unsubscribed slice is never stored.

## Plan

### Approach overview

This repo builds against the **wire protocol** defined by the back-end (SYN-133), so the
client library work starts once that contract is settled (the design spike SYN-131 and
protocol SYN-133 in `soulofyoga/etl`). The library is built first as a standalone, testable
dependency (mockable against the protocol without a live server), then wired into the template
build with a worked example. Kept high-level by request; deepened later via `/plan-story`.

### Story decomposition

Ordered by dependency. Repo ownership marked. (Stories 1–4 live in `soulofyoga/etl`; 5–6 in
this repo.)

1. **sync-algorithm-design** *(soulofyoga/etl — design spike, gates all)* — the decision record (change semantics, commit vs command order, distributed sequencing, slice model).
2. **change-log-outbox** *(soulofyoga/etl — backend)* — transactional-outbox change feed + commit-ordered cursor + soft-delete propagation.
3. **sync-protocol-and-slices** *(soulofyoga/etl — backend)* — the wire protocol this repo consumes: response-embedded sync block, cursor, aggregate-slice subscription, bootstrap + reconciliation.
4. **websocket-push-transport** *(soulofyoga/etl — backend, later)* — push channel reusing the same protocol.
5. **client-replica-sync-library** *(plexq-react-ui-template — this repo)* — the reusable sync library: replica store, idempotent version-keyed apply, soft-delete pruning, cursor management, slice-subscription API, reconciliation; transport-agnostic; packaged as a dependency.
6. **template-integration** *(plexq-react-ui-template — this repo)* — wire the library into the template build as the default data layer; worked slice/aggregate view demonstrating the bootstrap→changefeed lifecycle.

### Risks

- **Protocol dependency across repos** — this repo's stories build to SYN-133's contract; if it shifts, the library moves with it. Treat the back-end protocol story as canonical.
- **Library generality vs template specificity** — the library must be project-agnostic (so any project can depend on it) while the template demonstrates one concrete wiring; keep the reusable core free of template-specific assumptions.
- **Packaging boundary** — where the library lives (a workspace package vs in-template module first, extracted later) is a `/plan-story` decision; avoid premature package-extraction overhead.
- **Reconciliation cost** — the backstop must stay cheap; for large slices, full re-snapshot may need bounding (out of scope at current scale, note for later).
