import { Schema } from "effect"
import { field, makeEntityId } from "~/lib/schema.ts"

/**
 * The User entity schema — single source of truth (ADR 0001): the mock db
 * Collection, the MSW handler request/response shapes, and the client types
 * are all derived from this one value.
 */

export const UserId = makeEntityId("UserId")
export type UserId = typeof UserId.Type

export const UserRole = Schema.Literal("admin", "member")
export type UserRole = typeof UserRole.Type

export const User = Schema.Struct({
  id: UserId,
  name: Schema.String.pipe(field({ title: "Name" })),
  email: Schema.String.pipe(field({ title: "Email" })),
  role: UserRole.pipe(field({ title: "Role" })),
  createdAt: Schema.DateFromString.pipe(field({ title: "Created" })),
})
export type User = typeof User.Type
