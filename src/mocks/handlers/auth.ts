import { Schema } from "effect"
import { HttpResponse, http } from "msw"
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
import { knownLogin } from "~/mocks/seed.ts"

/**
 * Auth endpoints. Tokens are stateless: "mock-(access|refresh)-<generation>",
 * so refresh rotation is a pure function of the presented token — no token
 * store to drift. Only the seeded admin credential pair logs in.
 */
export const authHandlers = [
  http.post("*/api/auth/login", async ({ request }) => {
    const decoded = await decodeLogin(request)
    if (decoded.status === "failure") return decoded.response
    const user = findKnownUser()
    if (user === undefined || decoded.value.email !== knownLogin.email || decoded.value.password !== knownLogin.password) {
      return errorResponse(401, `Invalid credentials for "${decoded.value.email}" — the mock API accepts only the seeded admin login`)
    }
    return HttpResponse.json(sessionFor(user, 1))
  }),

  http.post("*/api/auth/refresh", async ({ request }) => {
    const decoded = await decodeRefresh(request)
    if (decoded.status === "failure") return decoded.response
    const generation = refreshGeneration(decoded.value.refreshToken)
    const user = findKnownUser()
    if (generation === undefined || user === undefined) {
      return errorResponse(
        401,
        `Refresh token "${decoded.value.refreshToken}" is not valid — sessions issue tokens as "mock-refresh-<generation>"`,
      )
    }
    return HttpResponse.json(sessionFor(user, generation + 1))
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

export const sessionTtlSeconds = 900

export const refreshGeneration = (refreshToken: string): number | undefined => {
  const match = /^mock-refresh-(\d+)$/.exec(refreshToken)
  return match?.[1] === undefined ? undefined : Number(match[1])
}

const decodeLogin = decodeRequestBody(LoginRequest)
const decodeRefresh = decodeRequestBody(RefreshRequest)
const decodeRegister = decodeRequestBody(RegisterRequest)
const decodePasswordReset = decodeRequestBody(PasswordResetRequest)
const decodeVerify = decodeRequestBody(VerifyEmailRequest)

const encodeSession = Schema.encodeSync(Session)
const encodePasswordReset = Schema.encodeSync(PasswordResetResponse)
const encodeVerify = Schema.encodeSync(VerifyEmailResponse)

const findKnownUser = (): User | undefined => usersCollection.findFirst((q) => q.where({ email: knownLogin.email }))

const sessionFor = (user: User, generation: number): typeof Session.Encoded =>
  encodeSession({
    accessToken: `mock-access-${generation}`,
    refreshToken: `mock-refresh-${generation}`,
    expiresIn: sessionTtlSeconds,
    user,
  })
