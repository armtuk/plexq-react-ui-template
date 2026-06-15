import type { Schema } from "effect"

/**
 * The static shape every DTO produced by {@link createEffectDto} carries: the
 * Effect `Schema` to validate against. `EffectValidationPipe` reads this off the
 * route handler's `metatype` (the DTO class) — the Effect-Schema analogue of the
 * `zodSchema` static that `@anatine/zod-nestjs`'s `createZodDto` plants.
 */
export interface EffectDtoStatic<A = unknown, I = unknown> {
  readonly effectSchema: Schema.Schema<A, I>
}

/**
 * Build a NestJS DTO class that carries its Effect `Schema` as a static field.
 *
 * TypeScript erases parameter type annotations at runtime, so a pipe can only
 * recover the schema if the *class reference* (the `metatype`) holds it. Extend
 * the returned class and the static survives erasure:
 *
 * ```ts
 * const CreateCat = Schema.Struct({ name: Schema.NonEmptyString, age: Schema.Int })
 * class CreateCatDto extends createEffectDto(CreateCat) {}
 *
 * // @Body() body: CreateCatDto  →  body is typed as { name: string; age: number }
 * ```
 *
 * The instance type is the schema's decoded type `A`, so handler params read as
 * the validated value, not the raw wire shape.
 */
export const createEffectDto = <A, I>(schema: Schema.Schema<A, I>): (new () => A) & EffectDtoStatic<A, I> => {
  // biome-ignore lint/complexity/noStaticOnlyClass: this base must be a class — it is extended and used as a NestJS metatype, not a namespace.
  class EffectDto {
    static readonly effectSchema = schema
  }
  return EffectDto as unknown as (new () => A) & EffectDtoStatic<A, I>
}
