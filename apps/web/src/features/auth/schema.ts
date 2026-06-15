import { Schema } from "effect"
import { User } from "~/features/users/schema.ts"
import { field } from "~/lib/schema.ts"

/**
 * Auth contract schemas — shared by the MSW auth handlers (request decode /
 * response encode) and the client auth flows (ADR 0001). Login, refresh, and
 * register all answer with a `Session`.
 */

export const LoginRequest = Schema.Struct({
  email: Schema.String.pipe(field({ title: "Email" })),
  password: Schema.String.pipe(field({ title: "Password" })),
})
export type LoginRequest = typeof LoginRequest.Type

export const Session = Schema.Struct({
  accessToken: Schema.String,
  refreshToken: Schema.String,
  expiresIn: Schema.Number,
  user: User,
})
export type Session = typeof Session.Type

export const RefreshRequest = Schema.Struct({
  refreshToken: Schema.String,
})
export type RefreshRequest = typeof RefreshRequest.Type

export const RegisterRequest = Schema.Struct({
  name: Schema.String.pipe(field({ title: "Name" })),
  email: Schema.String.pipe(field({ title: "Email" })),
  password: Schema.String.pipe(field({ title: "Password" })),
})
export type RegisterRequest = typeof RegisterRequest.Type

export const PasswordResetRequest = Schema.Struct({
  email: Schema.String.pipe(field({ title: "Email" })),
})
export type PasswordResetRequest = typeof PasswordResetRequest.Type

export const PasswordResetResponse = Schema.Struct({
  message: Schema.String,
})
export type PasswordResetResponse = typeof PasswordResetResponse.Type

export const VerifyEmailRequest = Schema.Struct({
  token: Schema.String,
})
export type VerifyEmailRequest = typeof VerifyEmailRequest.Type

export const VerifyEmailResponse = Schema.Struct({
  verified: Schema.Boolean,
})
export type VerifyEmailResponse = typeof VerifyEmailResponse.Type
