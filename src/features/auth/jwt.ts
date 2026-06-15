import { Option, Schema } from "effect"
import { UserRole } from "~/features/users/schema.ts"

/**
 * Mock JWT codec — pure functions shared by the MSW auth handlers (minting)
 * and the client (expiry checks, claims reads). Tokens are JWT-shaped
 * (`header.payload.mock-signature`) but unsigned: the "signature" is a fixed
 * marker, which is exactly the production difference docs/auth-adapters.md
 * documents. Claims survive rotation via the `generation` counter.
 */

export const MockJwtClaims = Schema.Struct({
  sub: Schema.String,
  email: Schema.String,
  role: UserRole,
  generation: Schema.Number,
  exp: Schema.Number,
})
export type MockJwtClaims = typeof MockJwtClaims.Type

export const accessTokenTtlSeconds = 900
export const refreshTokenTtlSeconds = 604_800

export const encodeMockJwt = (claims: MockJwtClaims): string =>
  `${encodedHeader}.${base64UrlEncode(JSON.stringify(claims))}.${mockSignature}`

/** Tampered, truncated, or non-JWT input is normal operation — the result is a value, never a throw. */
export const decodeMockJwt = (token: string): MockJwtClaims | undefined => {
  const parts = token.split(".")
  if (parts.length !== 3 || parts[2] !== mockSignature || parts[1] === undefined) return undefined
  const payload = base64UrlDecode(parts[1])
  if (payload === undefined) return undefined
  return Option.getOrUndefined(Schema.decodeUnknownOption(MockJwtClaims)(parseJson(payload)))
}

export const isTokenFresh = (claims: MockJwtClaims, nowMs: number): boolean => claims.exp * 1000 > nowMs

const mockSignature = "mock-signature"

const base64UrlEncode = (value: string): string => btoa(value).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")

const base64UrlDecode = (value: string): string | undefined => {
  try {
    return atob(value.replaceAll("-", "+").replaceAll("_", "/"))
  } catch {
    return undefined
  }
}

const parseJson = (value: string): unknown => {
  try {
    return JSON.parse(value)
  } catch {
    return undefined
  }
}

const encodedHeader = base64UrlEncode(JSON.stringify({ alg: "none", typ: "JWT" }))
