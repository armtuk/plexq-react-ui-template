import { Schema } from "effect"
import { accessTokenTtlSeconds, encodeMockJwt, refreshTokenTtlSeconds } from "~/features/auth/jwt.ts"
import type { Session } from "~/features/auth/schema.ts"
import { useAuthStore } from "~/features/auth/store.ts"
import { User, type UserRole } from "~/features/users/schema.ts"
import { knownLogins } from "~/mocks/seed.ts"

/**
 * Deterministic auth helpers for tests. Minted claims match the seeded
 * admin/member users, so tokens pass the mock API's bearer gate.
 */

const subjects: Record<UserRole, { sub: string; email: string }> = {
  admin: { sub: "user-admin", email: knownLogins.admin.email },
  member: { sub: "user-member", email: knownLogins.member.email },
}

export const mintAccessToken = (role: UserRole, generation = 1): string => mint(role, generation, accessTokenTtlSeconds)

export const mintRefreshToken = (role: UserRole, generation = 1): string => mint(role, generation, refreshTokenTtlSeconds)

export const mintExpiredAccessToken = (role: UserRole, generation = 1): string => mint(role, generation, -60)

/** A complete Session matching the seeded user for `role` — claims pass the mock API's bearer gate. */
export const buildTestSession = (role: UserRole, expiresInSeconds = accessTokenTtlSeconds): Session => ({
  accessToken: mint(role, 1, expiresInSeconds),
  refreshToken: mintRefreshToken(role),
  expiresIn: expiresInSeconds,
  user: decodeUser({
    id: subjects[role].sub,
    name: subjectNames[role],
    email: subjects[role].email,
    role,
    createdAt: "2026-01-05T09:00:00.000Z",
  }),
})

/** Seed the in-memory session as if `role` had logged in — browser tests call this before renderRoute. */
export const loginAs = (role: UserRole): void => {
  useAuthStore.getState().setSession(buildTestSession(role))
}

export const logoutTestSession = (): void => {
  useAuthStore.getState().clearSession()
}

const subjectNames: Record<UserRole, string> = { admin: "Ada Lovelace", member: "Grace Hopper" }

const decodeUser = Schema.decodeUnknownSync(User)

const mint = (role: UserRole, generation: number, ttlSeconds: number): string =>
  encodeMockJwt({ ...subjects[role], role, generation, exp: Math.floor(Date.now() / 1000) + ttlSeconds })
