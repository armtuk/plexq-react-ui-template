---
id: plexq-reference-template
title: Plexq Reference Template — UI + Server Monorepo
type: system
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-15
updated: 2026-06-15
---

# System: Plexq Reference Template (UI + Server)

## Vision

A best-in-class, evergreen **reference template** — a teaching artifact, not a product — that
encodes current (2026) best-practice choices, with written rationale (ADRs), for building
**both the client and the server** of a modern web application.

It began life as a React SPA reference and is now a **Turborepo monorepo** spanning a reference
UI and reference NestJS server implementations that share one typed contract layer (Effect
Schema). The bar is structural quality: zero WET code, zero hacks, no half-rendered or
half-validated states — every decision is *demonstrated*, not asserted.

## Scope boundary

**In this repo** (`apps/*`, `packages/*`, repo-wide tooling):

- `apps/web` — the reference React SPA (the original artifact; MSW-backed, no real backend).
- `apps/nest-rest-api` — a reference NestJS REST service.
- `apps/nest-graphql-api` — a reference NestJS GraphQL service (planned; see its story).
- `packages/effect-schema-validation` — a shared NestJS validation pipe built on the same
  Effect Schema contract the SPA uses; the seed of a shared client/server contract layer.
- Repo-wide plumbing: Turborepo + pnpm workspaces, one root Biome config, a shared tsconfig
  base, CircleCI, Renovate.

**Out of scope / cross-cutting** (not here):

- A real production backend, tenant, or persistence — the server apps are reference demos and
  the SPA's "API" is MSW. The SPA does not depend on the server apps.
- The authoring guidance this repo is the living companion to (`react.md` and friends) — that
  lives in `plexq-ai-resources`; here we *demonstrate* it.
- The `data-sync-engine` feature (client replica sync) is tracked separately under
  `.agents/plans/` and is its own concern.
- Multi-repo / cross-cutting membership is recorded via PM links, never as on-disk structure.

## Key cross-cutting context

- **One contract, two ends.** Effect Schema is the single source of truth for types and
  validation across client and server (ADR 0001); the validation pipe (ADR 0009) carries that
  same contract onto NestJS, and the planned GraphQL app proves it is transport-agnostic.
  Demonstrating the *same* schema discipline on both ends is this monorepo's reason to exist.
- **Reference, not runtime.** Each app is an independently runnable demonstration, not a piece
  of one deployed system.
- **This doc stays at vision/scope altitude.** Stack details and the *why* of each technology
  live in `README.md` and `docs/decisions/` (ADRs); engineering tenets and house style live in
  the constitution (`CLAUDE.md` / `.agents/general.md`). `system.md` does not duplicate them.

## Links

- PM project (Airtable): https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
- Decisions: `docs/decisions/` — start with 0001 (Effect Schema contract), 0007 (pure-SPA + MSW),
  0009 (Turborepo split + NestJS validation pipe).
- Companion guidance repo: `plexq-ai-resources` (`react.md`, the planning-artifacts scheme).
