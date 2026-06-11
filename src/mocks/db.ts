import { Collection } from "@msw/data"
import type { StandardSchemaV1 } from "@standard-schema/spec"
import { Schema } from "effect"
import { User } from "~/features/users/schema.ts"

/**
 * The mock data store. Each Collection is defined directly from the shared
 * Effect Schema entity (via Schema.standardSchemaV1) so mock data, runtime
 * validation, and TS types share one source (ADR 0001).
 */
export const usersCollection: Collection<StandardSchemaV1<typeof User.Encoded, User>> = new Collection({
  schema: Schema.standardSchemaV1(User),
})
