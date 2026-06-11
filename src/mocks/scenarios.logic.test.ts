import { Schema } from "effect"
import { describe, expect, it } from "vitest"
import { Session } from "~/features/auth/schema.ts"
import { User } from "~/features/users/schema.ts"
import { paginated } from "~/lib/schema.ts"
import loginBadPayload from "~/mocks/exemplars/login.invalid-bad-payload.json"
import { emptyUsersPageOn, expiredTokenOnceOn, serverErrorOnceOn } from "~/mocks/scenarios.ts"
import { server } from "~/mocks/server.ts"

const decodeUsersPage = Schema.decodeUnknownSync(paginated(User))
const decodeSession = Schema.decodeUnknownSync(Session)

const getUsers = async (): Promise<Response> => fetch("http://localhost/api/users")

const postJson = async (path: string, body: unknown): Promise<Response> =>
  fetch(`http://localhost${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })

describe("scenario overrides (per-test server.use)", () => {
  it("serves a 401 once, then the refresh-then-retry flow succeeds (expired token)", async () => {
    server.use(expiredTokenOnceOn("/api/users"))
    const first = await getUsers()
    expect(first.status).toBe(401)

    const refreshed = await postJson("/api/auth/refresh", { refreshToken: "mock-refresh-1" })
    expect(refreshed.status).toBe(200)
    const session = decodeSession(await refreshed.json())
    expect(session.refreshToken).toBe("mock-refresh-2")

    const retried = await getUsers()
    expect(retried.status).toBe(200)
    expect(decodeUsersPage(await retried.json()).total).toBe(25)
  })

  it("returns the empty envelope with total 0 (empty scenario)", async () => {
    server.use(emptyUsersPageOn("/api/users"))
    const page = decodeUsersPage(await (await getUsers()).json())
    expect(page.items).toEqual([])
    expect(page.total).toBe(0)
  })

  it("serves a 500 envelope once, recovering on the next request (error scenario)", async () => {
    server.use(serverErrorOnceOn("/api/users"))
    const failed = await getUsers()
    expect(failed.status).toBe(500)
    expect(await failed.json()).toEqual({ status: 500, message: 'Scenario "error": simulated internal server error' })
    expect((await getUsers()).status).toBe(200)
  })
})

describe("malformed request bodies (exemplar-driven)", () => {
  it("rejects the bad login payload with a 400 naming the offending fields and value", async () => {
    const response = await postJson("/api/auth/login", loginBadPayload)
    expect(response.status).toBe(400)
    const body: { status: number; message: string } = await response.json()
    expect(body.status).toBe(400)
    expect(body.message).toContain('{"email":123}')
    expect(body.message).toContain("email")
    expect(body.message).toContain("password — is missing")
  })
})
