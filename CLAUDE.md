# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A best-in-class **reference template monorepo** — a teaching artifact, not a product —
demonstrating current (2026) best-practice choices, with written rationale (ADRs), for building
**both the client and the server** of a modern web app. Managed with Turborepo + pnpm
workspaces; the canonical vision lives in `.agents/plans/system.md`.

Workspaces:
- `apps/web` — the reference **React SPA** (the original artifact), exercised through realistic
  auth-gated pages: data tables, rich-text editing, drag-and-drop, charts, flow diagrams, nested
  settings, full auth flows, i18n, and accessibility-first testing. MSW is its API.
- `apps/nest-rest-api` — a reference **NestJS REST** service.
- `apps/nest-graphql-api` — a reference **NestJS GraphQL** service (planned).
- `packages/effect-schema-validation` — a NestJS validation pipe built on the **same Effect
  Schema contract** the SPA uses (one contract, client + server).

Quality bar: zero WET code, zero hacks, no raw inline `useEffect`, no half-rendered auth or
half-validated states. In the SPA, auth → page data → render ordering is structural (TanStack
Router `beforeLoad`).

## Project Management

- Tool: Airtable (see `.agents/project-tooling/airtable.md`).
- **Client reference: `Self`** (record `rec7vWMybBB9sSwnG`). Default owner: Alex Turner (`reckLIMSuEhqVKCJT`).
- This feature: Airtable project `recE8rV5iXlpPdtPh`, ticket prefix `RUT`.
- Plans live in `.agents/plans/react-ui-template/` (see `.agents/guidance/planning-artifacts.md`).

## Tech Stack (decided 2026-06-10 — rationale in `.claude/cache/decisions.md`)

| Technology | Purpose |
|------------|---------|
| Vite 8 / React 19 / TypeScript 6 / pnpm | Build + language |
| TanStack Router v1 (file-based) + Query v5 | Routing, auth gating, data preloading, URL-as-state |
| shadcn/ui on **Base UI** primitives, Tailwind v4, CVA | Components + styling (CSS-first, no Tailwind config file) |
| TanStack Form v1 + Zod v4 | Forms + single-schema validation |
| Lexical + @lexical/markdown | Rich-text editor with markdown view |
| i18next 26 + react-i18next 17 | i18n (typed keys, pre-init, lazy namespaces) |
| Zustand v5 | Client state (session + UI prefs only) |
| ky | HTTP client (bearer + single-flight 401 refresh hooks) |
| MSW v2 + @mswjs/data | Embedded mock API (dev, tests, demo) |
| @dnd-kit/core 6.x · shadcn charts (Recharts v3) · @xyflow/react v12 | DnD, line chart, flow diagram |
| Vitest 4 (node unit + browser-mode components) · Playwright E2E + axe | Testing |
| Biome v2 | Lint + format (single binary) |
| CircleCI · Renovate | CI + rolling upgrades |

## Notes

- `apps/web` is a pure client-side SPA; no SSR; no real backend — MSW is its API. The NestJS
  server apps are independent reference demos and do not back the SPA.
- React Compiler deliberately omitted; @dnd-kit/react v0.x deliberately ignored in Renovate.
- Settings page adapts the recursive Zod-driven renderer from `~/work/personal/matchfit-ui` (rebuilt controlled — see story RUT-95 notes for keep/avoid lists).
- Check `.claude/cache/` (research.md, decisions.md) before re-researching anything.

## On-Demand Context

| Topic | Files |
| :---- | :---- |
| General Guidance | .agents/general.md |
| React guidance (authoritative for this repo) | .agents/frameworks/react/react.md |
| TypeScript | .agents/languages/typescript/*.md |
| Testing | .agents/tests.md |
| Anti-patterns | .agents/anti-patterns-things-considered-harmful.md |
| Planning artifacts | .agents/guidance/planning-artifacts.md |
| Airtable PM | .agents/project-tooling/airtable.md |
