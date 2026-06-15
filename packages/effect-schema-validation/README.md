# @plexq/effect-schema-validation

An [Effect `Schema`](https://effect.website/docs/schema/introduction/) validation pipe and
`createEffectDto` factory for [NestJS](https://nestjs.com) — the Effect-Schema analogue of
[`@anatine/zod-nestjs`](https://github.com/anatine/zod-plugins)'s `ZodValidationPipe`.

One Effect `Schema` becomes your validation rule, your DTO type, and your handler's input
type — the same single-source-of-truth contract principle the web app applies (ADR 0001),
now on the server. No OpenAPI/Swagger bridge is included (out of scope by design).

## Why this exists

The NestJS ecosystem has a mature Zod pipe (`@anatine/zod-nestjs`) but no comparable,
production-ready Effect-Schema equivalent — only pre-1.0 packages and example repos, none
with proper error formatting. This package fills that gap in ~two small files.

## Install

It's a workspace package here; an app depends on it via `workspace:*`. Peers:

```jsonc
{ "peerDependencies": { "@nestjs/common": ">=10", "effect": ">=3.10" } }
```

## Usage

```ts
// 1. Define the contract once, as an Effect Schema.
import { Schema } from "effect"
export const CreateCat = Schema.Struct({
  name: Schema.NonEmptyString,
  age: Schema.Int.pipe(Schema.greaterThanOrEqualTo(0)),
})

// 2. Make a DTO that carries the schema as a static (survives TS type erasure).
import { createEffectDto } from "@plexq/effect-schema-validation"
export class CreateCatDto extends createEffectDto(CreateCat) {}

// 3. Register the pipe once, globally (or per-controller / per-handler).
import { EffectValidationPipe } from "@plexq/effect-schema-validation"
app.useGlobalPipes(new EffectValidationPipe())

// 4. Annotate the param. `body` arrives validated and decoded.
@Post()
create(@Body() body: CreateCatDto) {
  // body: { name: string; age: number } — excess keys dropped, defaults applied
  return this.cats.create(body)
}
```

## How it works

`EffectValidationPipe` reads `metadata.metatype` — the DTO class NestJS hands every pipe via
`emitDecoratorMetadata` — and recovers the `effectSchema` static that `createEffectDto`
planted (exactly how `ZodValidationPipe` reads `metatype.zodSchema`). Then:

- **no carried schema** (primitives, untyped params) → value passes through untouched;
- **valid** → returns `Schema.decodeUnknownEither`'s decoded value (excess keys dropped,
  transforms and defaults applied);
- **invalid** → throws `400 Bad Request` with one `"path: message"` string per issue, via
  `ParseResult.ArrayFormatter` (every issue, `{ errors: "all" }`, not just the first).

## Notes

- Because the pipe relies on `emitDecoratorMetadata`, consuming apps must run a transform
  that emits it — `tsc`/`nest build` do; under Vitest use the SWC plugin (see `apps/nest-rest-api`).
- This is a tsc-emitted CommonJS package (NodeNext); `.ts` import extensions are rewritten
  to `.js` on build via `rewriteRelativeImportExtensions`.
