import { HttpResponse, http } from "msw"
import { describe, expect, it, vi } from "vitest"
import { decodeMockJwt } from "~/features/auth/jwt.ts"
import { getJson, setSessionExpiredHandler } from "~/features/auth/service.ts"
import { useAuthStore } from "~/features/auth/store.ts"
import { User } from "~/features/users/schema.ts"
import { ApiError, runEffect } from "~/lib/runtime.ts"
import { paginated } from "~/lib/schema.ts"
import { server } from "~/mocks/server.ts"
import { buildTestSession, mintExpiredAccessToken } from "~/test/auth.ts"

const usersUrl = "http://localhost/api/users"
const usersPage = paginated(User)

const bearerGeneration = (request: Request): number | undefined =>
  decodeMockJwt((request.headers.get("Authorization") ?? "").replace("Bearer ", ""))?.generation

describe("single-flight 401 refresh (the authed request layer)", () => {
  it("coalesces concurrent 401s into exactly one refresh, then every request succeeds", async () => {
    useAuthStore.getState().setSession(buildTestSession("admin"))
    let refreshCalls = 0
    server.use(
      // Counting pass-through: fall to the real refresh handler after counting.
      http.post("*/api/auth/refresh", () => {
        refreshCalls += 1
        return undefined
      }),
      // 401 every request still presenting the generation-1 token; rotated tokens fall through.
      http.get("*/api/users", ({ request }) =>
        bearerGeneration(request) === 1 ? HttpResponse.json({ status: 401, message: "expired" }, { status: 401 }) : undefined,
      ),
    )

    const [first, second] = await Promise.all([runEffect(getJson(usersUrl, usersPage)), runEffect(getJson(usersUrl, usersPage))])

    expect(first.total).toBe(25)
    expect(second.total).toBe(25)
    expect(refreshCalls).toBe(1)
    const session = useAuthStore.getState().session
    expect(session === null ? undefined : decodeMockJwt(session.accessToken)?.generation).toBe(2)
  })

  it("clears the session and notifies the expiry handler when the refresh itself fails", async () => {
    const expired = vi.fn()
    setSessionExpiredHandler(expired)
    useAuthStore.getState().setSession({ ...buildTestSession("admin", -60), refreshToken: mintExpiredAccessToken("admin") })

    const failure: unknown = await runEffect(getJson(usersUrl, usersPage)).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 401 })
    expect(useAuthStore.getState().session).toBeNull()
    expect(expired).toHaveBeenCalledTimes(1)
    setSessionExpiredHandler(undefined)
  })

  it("fails unauthenticated requests with a 401 ApiError without notifying expiry", async () => {
    const expired = vi.fn()
    setSessionExpiredHandler(expired)
    useAuthStore.getState().clearSession()

    const failure: unknown = await runEffect(getJson(usersUrl, usersPage)).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 401, message: "Not authenticated" })
    expect(expired).not.toHaveBeenCalled()
    setSessionExpiredHandler(undefined)
  })

  it("retries at most once: a request that still 401s after a successful refresh fails outright", async () => {
    useAuthStore.getState().setSession(buildTestSession("admin"))
    let refreshCalls = 0
    server.use(
      http.post("*/api/auth/refresh", () => {
        refreshCalls += 1
        return undefined
      }),
      http.get("*/api/users", () => HttpResponse.json({ status: 401, message: "always denied" }, { status: 401 })),
    )

    const failure: unknown = await runEffect(getJson(usersUrl, usersPage)).then(
      () => undefined,
      (error: unknown) => error,
    )

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 401, message: "always denied" })
    expect(refreshCalls).toBe(1)
  })
})
