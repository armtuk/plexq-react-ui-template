import { Schema } from "effect"

/**
 * The create-cat request contract. One Effect `Schema` drives validation (via the
 * pipe), the DTO type, and the service input type — the same single-source-of-truth
 * principle the web app applies (ADR 0001), now on the server.
 */
export const CreateCat = Schema.Struct({
  name: Schema.NonEmptyString,
  age: Schema.Int.pipe(Schema.greaterThanOrEqualTo(0)),
  breed: Schema.optionalWith(Schema.NonEmptyString, { default: () => "unknown" }),
})
export type CreateCat = typeof CreateCat.Type

/** A persisted cat: the create contract plus a server-assigned id. */
export const Cat = Schema.Struct({
  id: Schema.Number,
  ...CreateCat.fields,
})
export type Cat = typeof Cat.Type
