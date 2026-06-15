# 0009 — Turborepo split; NestJS Effect-Schema validation pipe

Date: 2026-06-15 · Status: accepted · Amends: 0007

## Context

The repo began as a single-package React SPA (ADR 0007). Two needs pushed it toward a
monorepo: (1) we wanted a server-side companion to demonstrate the same Effect-Schema
contract on the wire, and (2) we needed somewhere to house a reusable NestJS validation
pipe — the Effect-Schema analogue of `@anatine/zod-nestjs`'s `ZodValidationPipe`, which has
no production-ready equivalent in the ecosystem (only pre-1.0 packages and example repos,
none with proper error formatting or a clean DTO factory).

## Decision

1. **Convert to a Turborepo + pnpm-workspace monorepo.** The SPA moves verbatim to
   `apps/web` (history preserved via `git mv`); root holds `pnpm-workspace.yaml`,
   `turbo.json`, a shared `tsconfig.base.json`, and the single Biome config that lints the
   whole tree. Root scripts delegate to `turbo run <task>`; CircleCI keeps its job shape but
   targets `apps/web` for Playwright and artifacts.
2. **Add `packages/effect-schema-validation`** — `EffectValidationPipe` + `createEffectDto`.
   The pipe recovers the schema from `metadata.metatype` (the DTO class) exactly as the Zod
   pipe reads `metatype.zodSchema`; `createEffectDto(schema)` plants an `effectSchema` static
   that survives TS type erasure. Valid input is returned decoded (excess keys dropped,
   defaults applied); invalid input throws `400` with one `ParseResult.ArrayFormatter`
   message per issue. **No OpenAPI/Swagger bridge** — out of scope by decision.
3. **Add `apps/nest-rest-api`** — a minimal NestJS REST service (a `cats` resource) that registers
   the pipe globally and proves it end-to-end (201 with decode, 400 with messages, excess-key strip).
   Named for its transport (REST) to leave room for a sibling `apps/nest-graphql-api` that will
   exercise the same pipe against GraphQL `@Args()` inputs.
4. **Tooling boundaries the split forced:**
   - The SPA `typecheck` becomes `tsc -b` (build mode) — a pre-existing latent fragility:
     plain `tsc --noEmit` only passed when a prior `tsc -b` had populated the composite
     `tsconfig.node` outputs, so it failed on a cold `turbo`/CI run.
   - The tsc-emitted CJS packages (`api`, the library) use NodeNext + `.ts` import extensions
     rewritten to `.js` via `rewriteRelativeImportExtensions`, keeping the SPA's house style.
   - Biome gains `unsafeParameterDecoratorsEnabled` (to parse `@Body()`/`@Param()`) and a
     `useImportType: off` override for `apps/nest-rest-api` — NestJS DI + `emitDecoratorMetadata` need
     value imports for constructor types and `@Body()` DTO metatypes; `import type` would
     silently break injection and validation.
   - Under Vitest, `apps/nest-rest-api` uses the SWC plugin so decorator metadata is emitted (Vitest's
     default transform strips it, breaking DI).

## Consequences

- One Effect `Schema` now drives validation, types, and handler input on the server, the
  same single-source-of-truth principle the SPA applies on the client (ADR 0001).
- The web app is unchanged in behavior: unit, component, and Playwright e2e suites all pass
  from `apps/web`. The NestJS service is an optional demonstration; it does not back the SPA.
- The validation library is consumable beyond this repo (publishable), filling a real gap in
  the NestJS + Effect ecosystem.
