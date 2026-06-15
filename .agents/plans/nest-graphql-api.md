---
id: nest-graphql-api
title: NestJS GraphQL API — Effect Schema validation over @Args
type: story
status: Pending
parent: none
project: https://airtable.com/appnae8GXuj1rNVoQ/tblQuFDLYQGrcoiTf/recE8rV5iXlpPdtPh
created: 2026-06-15
updated: 2026-06-15
---

# Story: NestJS GraphQL API — Effect Schema validation over @Args

## Definition

### User story
As a developer adopting this monorepo's NestJS + Effect-Schema patterns
I want a second NestJS app that serves the same `cats` domain over **GraphQL** and validates
inputs with the existing `EffectValidationPipe`
So that the template proves the validation pipe is **transport-agnostic** — one pipe, one
`createEffectDto` factory, reused unchanged across REST (`@Body()`) and GraphQL (`@Args()`).

### Acceptance criteria
- A new workspace app `apps/nest-graphql-api` (`@plexq/nest-graphql-api`) builds, typechecks,
  lints, and tests green, and is picked up by `turbo` like the other packages.
- **Code-first GraphQL** (`@nestjs/graphql` + `@nestjs/apollo` + `@apollo/server` + `graphql`)
  with an auto-generated SDL (`autoSchemaFile`), exposing:
  - `query cats: [Cat!]!`
  - `query cat(id: Int!): Cat` (not-found surfaces as a GraphQL error)
  - `mutation createCat(input: CreateCatInput!): Cat!`
- `EffectValidationPipe` is registered globally (`app.useGlobalPipes`) and is the **exact same
  class** from `@plexq/effect-schema-validation` — no pipe code changes. It validates the
  `@Args('input')` value because the arg's `metatype` is the `CreateCatInput` class.
- **InputType approach A (parallel declarations)**: `CreateCatInput` is an `@InputType()` class
  whose fields carry `@Field()` decorators (for SDL generation) and which also exposes the
  `static effectSchema = CreateCat` that the pipe reads. The `@Field` shape and the Effect
  Schema are declared side by side; the duplication is intentional and documented, with
  schema-derived `@Field` generation noted as a future direction (parallels the deferred
  OpenAPI bridge on the REST side).
- A valid `createCat` mutation returns the decoded entity (excess keys dropped, `breed` default
  applied); an invalid mutation returns a GraphQL `errors` array carrying the pipe's `400`
  `"path: message"` strings (BadRequestException surfaces through Apollo's error extensions).
- Tests: a service unit test (`*.test.ts`, node) and a resolver e2e test that POSTs GraphQL
  operations to the running app via supertest (valid → `data`, invalid → `errors`, excess-key
  strip). Same SWC-under-Vitest decorator-metadata setup as `nest-rest-api`.
- Docs: `apps/nest-graphql-api` README; ADR 0009 updated (or a short ADR 0010) to record that
  the pipe is exercised across two transports and the parallel-declaration decision.

### Notes / Open questions
- The `cat.schema.ts` Effect Schema is duplicated from `nest-rest-api` for now (each app stays
  self-contained). Extracting a shared `packages/cats-contract` is possible but deliberately out
  of scope — revisit only if a third consumer appears (rule of three).
- GraphQL error shape: confirm at build time exactly where Apollo places the BadRequestException
  body (`extensions.originalError.message` vs top-level) and assert against the real shape, not a
  guess.
- Playground/introspection left at NestJS defaults; no auth on the GraphQL endpoint (matches the
  REST demo's scope).

## Plan

### Architectural constraints — VERIFY BEFORE WRITING ANY TASK
(from `.agents/general.md`, `typescript/*.md`, and the conventions already set by `nest-rest-api`)
- **Reuse, do not reinvent**: import `EffectValidationPipe` + `createEffectDto` from
  `@plexq/effect-schema-validation` (workspace:*). The pipe is NOT modified by this story.
- **No `private` keyword**: use `readonly` parameter properties for DI and `#private` fields for
  internal state (as `nest-rest-api`'s service does).
- **`.ts` relative import extensions** + NodeNext + `rewriteRelativeImportExtensions`, mirroring
  `nest-rest-api/tsconfig.json`.
- **Biome**: the existing `apps/api/**`→`apps/nest-rest-api/**` `useImportType: off` override must
  be EXTENDED to cover `apps/nest-graphql-api/**` (same NestJS DI + emitDecoratorMetadata reason;
  GraphQL `@Field`/`@InputType`/`@ObjectType` also rely on value imports). `unsafeParameterDecoratorsEnabled`
  already covers parameter decorators globally.
- **SWC under Vitest** for decorator metadata (copy `nest-rest-api/vitest.config.ts` verbatim).
- **NEVER stage** `.agents/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`.

### Files to read — READ THESE BEFORE IMPLEMENTING
- `apps/nest-rest-api/**` in full — this story is its GraphQL twin; copy the tsconfig/vitest/
  nest-cli/package shapes and the `cats.service.ts` (reused almost verbatim), `cat.schema.ts`
  (reused), and the SWC test setup.
- `packages/effect-schema-validation/src/{create-effect-dto,effect-validation.pipe}.ts` +
  its README — confirm the pipe reads `metatype.effectSchema` and that `@Args` metatype is the
  InputType class.
- `biome.json` — the `overrides` array to extend.
- `turbo.json`, root `package.json` — confirm no per-package wiring needed (globs already cover
  `apps/*`); root scripts already fan out via turbo.
- `docs/decisions/0009-turborepo-and-effect-validation-pipe.md` — the ADR to amend.

### Files to create / change
- **New app `apps/nest-graphql-api/`:**
  - `package.json` (`@plexq/nest-graphql-api`; deps: `@nestjs/{common,core,platform-express,graphql,apollo}`,
    `@apollo/server`, `graphql`, `@plexq/effect-schema-validation` workspace:*, `effect`,
    `reflect-metadata`, `rxjs`; devDeps mirror `nest-rest-api` + `@nestjs/testing`)
  - `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts` (copied & adjusted)
  - `src/main.ts` (bootstrap + `useGlobalPipes(new EffectValidationPipe())`)
  - `src/app.module.ts` (`GraphQLModule.forRoot<ApolloDriverConfig>({ driver: ApolloDriver, autoSchemaFile: true })` + CatsModule wiring)
  - `src/cats/cat.schema.ts` (Effect `CreateCat`/`Cat` — reused)
  - `src/cats/cat.model.ts` (`@ObjectType() Cat`, `@InputType() CreateCatInput { @Field()… ; static effectSchema = CreateCat }`)
  - `src/cats/cats.service.ts` (reused in-memory store)
  - `src/cats/cats.resolver.ts` (`@Resolver(() => Cat)` with `@Query`/`@Mutation`)
  - `src/cats/cats.service.test.ts`, `src/cats/cats.resolver.test.ts`
  - `README.md`
- **Change `biome.json`**: extend the `useImportType: off` override `includes` to also match
  `apps/nest-graphql-api/**` (or add a second override entry).
- **Change README.md** (root): add `nest-graphql-api/` to the workspace-layout blocks.
- **Change `docs/decisions/0009-*.md`** (or add `0010`): record the two-transport proof.

### Patterns to follow
- **InputType (approach A)** — the crux:
  ```ts
  import { Field, InputType, Int, ObjectType } from "@nestjs/graphql"
  import { CreateCat } from "./cat.schema.ts"

  @ObjectType()
  export class Cat {
    @Field(() => Int) id!: number
    @Field() name!: string
    @Field(() => Int) age!: number
    @Field() breed!: string
  }

  @InputType()
  export class CreateCatInput {
    @Field() name!: string
    @Field(() => Int) age!: number
    @Field({ nullable: true }) breed?: string
    // The pipe reads this static; @Field decorators above drive the SDL. Kept in sync by hand
    // (approach A) — schema-derived @Field generation is a documented future direction.
    static readonly effectSchema = CreateCat
  }
  ```
  Note: do NOT `extends createEffectDto(CreateCat)` here — the class needs its own `@Field`
  properties for SDL. Attaching `static effectSchema` directly is the GraphQL adaptation of the
  same "metatype carries the schema" contract.
- **Resolver** — `@Mutation(() => Cat) createCat(@Args("input") input: CreateCatInput): Cat`.
  `input` arrives already decoded by the global pipe (validated, `breed` defaulted). `@Query(() => [Cat])
  cats()` and `@Query(() => Cat, { nullable: true }) cat(@Args("id", { type: () => Int }) id: number)`.
- **Service** — copy `nest-rest-api/src/cats/cats.service.ts` (NotFoundException → GraphQL error
  automatically).
- **Resolver e2e test** — `Test.createTestingModule({ imports: [AppModule] })`, `app.useGlobalPipes(new EffectValidationPipe())`,
  `app.init()`, then `request(app.getHttpServer()).post("/graphql").send({ query: "mutation { createCat(input: { name: \"Tom\", age: 3 }) { id name breed } }" })`.
  Assert `body.data.createCat` on valid; assert `body.errors` contains the `name:`/`age:` messages on invalid
  (decode the real Apollo error shape first — see open question).

### Step-by-step tasks
1. **Scaffold the app** — copy `nest-rest-api`'s `nest-cli.json`, `tsconfig*.json`, `vitest.config.ts`;
   write `package.json` with the GraphQL deps; `pnpm install`.
   - VALIDATE: `pnpm --filter @plexq/nest-graphql-api exec tsc -v` resolves; `pnpm install` clean.
2. **Domain + models** — `cat.schema.ts` (reuse), `cat.model.ts` (`@ObjectType`/`@InputType` per pattern),
   `cats.service.ts` (reuse).
   - VALIDATE: `pnpm --filter @plexq/nest-graphql-api typecheck`.
3. **Resolver + module + bootstrap** — `cats.resolver.ts`, `app.module.ts` (Apollo driver + autoSchemaFile),
   `main.ts` (global pipe).
   - VALIDATE: `pnpm --filter @plexq/nest-graphql-api build` (nest build emits dist + the generated schema).
4. **Biome override** — extend `apps/nest-graphql-api/**` into the `useImportType: off` override.
   - VALIDATE: `pnpm lint`.
5. **Tests** — service unit + resolver e2e (valid/invalid/excess-key).
   - VALIDATE: `pnpm --filter @plexq/nest-graphql-api test`.
6. **Docs** — app README; amend ADR 0009 (or add 0010); add to root README workspace layout.
   - VALIDATE: `pnpm lint` (md unaffected) + manual read.
7. **Full monorepo green** — `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

### Testing strategy
- **Unit (node)**: `CatsService` (id assignment, NotFound) — reused coverage.
- **e2e (vitest + supertest + SWC)**: GraphQL `createCat` happy path (decoded, defaulted),
  sad path (`errors` carry per-issue messages), excess-key strip; a `cats` query after create.
- **Edge cases**: `cat(id)` miss → GraphQL error; the pipe runs exactly once per `@Args` (no double
  validation); confirm the same pipe instance works without GraphQL-specific configuration.

### Validation commands
- **L1 style**: `pnpm lint`
- **L2 types**: `pnpm typecheck`
- **L3 tests**: `pnpm test`
- **L4 build/manual**: `pnpm build`; `pnpm --filter @plexq/nest-graphql-api dev` → open the
  Apollo sandbox, run a valid + an invalid `createCat`, confirm decoded result and the
  validation-error messages; `git check-ignore .claude CLAUDE.md .agents AGENTS.md`
