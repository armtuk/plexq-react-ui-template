import type { Brand } from "effect"
import { Schema } from "effect"

/**
 * Local chokepoint for Effect Schema branding/annotation helpers (ADR 0001).
 * Every branded ID and field annotation in the app goes through this module so
 * a future Schema v3 → v4 migration touches exactly one file.
 */

export type EntityId<B extends string> = string & Brand.Brand<B>

export const makeEntityId = <const B extends string>(brand: B): Schema.BrandSchema<EntityId<B>, string, never> =>
  Schema.String.pipe(Schema.brand(brand))

export const FieldWidgetId = Symbol.for("plexq/fieldWidget")
export type FieldWidget = "switch" | "text" | "textarea" | "select" | "number"

export interface FieldAnnotations {
  title?: string
  description?: string
  widget?: FieldWidget
}

export const field =
  (annotations: FieldAnnotations) =>
  <A, I, R>(schema: Schema.Schema<A, I, R>): Schema.Schema<A, I, R> =>
    schema.annotations({
      ...(annotations.title === undefined ? {} : { title: annotations.title }),
      ...(annotations.description === undefined ? {} : { description: annotations.description }),
      ...(annotations.widget === undefined ? {} : { [FieldWidgetId]: annotations.widget }),
    })

export interface Paginated<A> {
  readonly items: ReadonlyArray<A>
  readonly page: number
  readonly pageSize: number
  readonly total: number
}

/** Envelope schema for every server-paginated list endpoint: one shape, every entity. */
export const paginated = <A, I, R>(item: Schema.Schema<A, I, R>): Schema.Schema<Paginated<A>, Paginated<I>, R> =>
  Schema.Struct({ items: Schema.Array(item), page: Schema.Number, pageSize: Schema.Number, total: Schema.Number })
