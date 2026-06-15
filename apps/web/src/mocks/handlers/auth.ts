import { Schema } from "effect"
import { HttpResponse, http } from "msw"
import { accessTokenTtlSeconds, decodeMockJwt, encodeMockJwt, isTokenFresh, refreshTokenTtlSeconds } from "~/features/auth/jwt.ts"
import {
  LoginRequest,
  PasswordResetRequest,
  PasswordResetResponse,
  RefreshRequest,
  RegisterRequest,
  Session,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from "~/features/auth/schema.ts"
import type { User } from "~/features/users/schema.ts"
import { usersCollection } from "~/mocks/db.ts"
import { decodeRequestBody, errorResponse } from "~/mocks/handlers/respond.ts"
import { knownLogins } from "~/mocks/seed.ts"

/**
 * Auth endpoints. Tokens are JWT-shaped and stateless: the claims carry the
 * user plus a `generation` counter, so refresh rotation is a pure function of
 * the presented token — no token store to drift. Two seeded credential pairs
 * log in (admin + member) so RBAC is demonstrable.
 */
export const authHandlers = [
  http.post("*/api/auth/login", async ({ request }) => {
    const decoded = await decodeLogin(request)
    if (decoded.status === "failure") return decoded.response
    const user = userForCredentials(decoded.value)
    if (user === undefined) {
      return errorResponse(
        401,
        `Invalid credentials for "${decoded.value.email}" — the mock API accepts only the seeded admin and member logins`,
      )
    }
    return HttpResponse.json(sessionFor(user, 1))
  }),

  http.post("*/api/auth/refresh", async ({ request }) => {
    const decoded = await decodeRefresh(request)
    if (decoded.status === "failure") return decoded.response
    const claims = decodeMockJwt(decoded.value.refreshToken)
    const user = claims === undefined ? undefined : usersCollection.findFirst((q) => q.where({ email: claims.email }))
    if (claims === undefined || user === undefined || !isTokenFresh(claims, Date.now())) {
      return errorResponse(401, "The refresh token is invalid or has expired — start a new session via /api/auth/login")
    }
    return HttpResponse.json(sessionFor(user, claims.generation + 1))
  }),

  http.post("*/api/auth/register", async ({ request }) => {
    const decoded = await decodeRegister(request)
    if (decoded.status === "failure") return decoded.response
    const existing = usersCollection.findFirst((q) => q.where({ email: decoded.value.email }))
    if (existing !== undefined) return errorResponse(409, `An account already exists for "${decoded.value.email}"`)
    const user = await usersCollection.create({
      id: `user-${decoded.value.email}`,
      name: decoded.value.name,
      email: decoded.value.email,
      role: "member",
      createdAt: new Date().toISOString(),
    })
    return HttpResponse.json(sessionFor(user, 1), { status: 201 })
  }),

  http.post("*/api/auth/password-reset", async ({ request }) => {
    const decoded = await decodePasswordReset(request)
    if (decoded.status === "failure") return decoded.response
    return HttpResponse.json(
      encodePasswordReset({ message: `If an account exists for "${decoded.value.email}", a reset link has been sent` }),
    )
  }),

  http.post("*/api/auth/verify", async ({ request }) => {
    const decoded = await decodeVerify(request)
    if (decoded.status === "failure") return decoded.response
    if (decoded.value.token !== validVerifyToken) {
      return errorResponse(400, `Verification token "${decoded.value.token}" is not valid or has expired`)
    }
    return HttpResponse.json(encodeVerify({ verified: true }))
  }),
]

export const validVerifyToken = "mock-verify-token"

const decodeLogin = decodeRequestBody(LoginRequest)
const decodeRefresh = decodeRequestBody(RefreshRequest)
const decodeRegister = decodeRequestBody(RegisterRequest)
const decodePasswordReset = decodeRequestBody(PasswordResetRequest)
const decodeVerify = decodeRequestBody(VerifyEmailRequest)

const encodeSession = Schema.encodeSync(Session)
const encodePasswordReset = Schema.encodeSync(PasswordResetResponse)
const encodeVerify = Schema.encodeSync(VerifyEmailResponse)

const userForCredentials = (login: LoginRequest): User | undefined => {
  const known = Object.values(knownLogins).some((pair) => pair.email === login.email && pair.password === login.password)
  return known ? usersCollection.findFirst((q) => q.where({ email: login.email })) : undefined
}

const sessionFor = (user: User, generation: number): typeof Session.Encoded => {
  const nowSeconds = Math.floor(Date.now() / 1000)
  const claims = { sub: user.id, email: user.email, role: user.role, generation }
  return encodeSession({
    accessToken: encodeMockJwt({ ...claims, exp: nowSeconds + accessTokenTtlSeconds }),
    refreshToken: encodeMockJwt({ ...claims, exp: nowSeconds + refreshTokenTtlSeconds }),
    expiresIn: accessTokenTtlSeconds,
    user,
  })
}
