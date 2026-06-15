import { HttpClient, type HttpClientError, HttpClientRequest } from "@effect/platform"
import { Effect, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { User } from "~/features/users/schema.ts"
import { ApiError, runEffect } from "~/lib/runtime.ts"
import { type Paginated, paginated } from "~/lib/schema.ts"
import { serverErrorOnceOn } from "~/mocks/scenarios.ts"
import { server } from "~/mocks/server.ts"
import { mintAccessToken } from "~/test/auth.ts"
import { clearUnhandledRequests, readUnhandledRequests } from "~/test/msw-unhandled.ts"

const decodeUsersPage = Schema.decodeUnknownSync(paginated(User))

const fetchUsersPage: Effect.Effect<Paginated<User>, ApiError | HttpClientError.HttpClientError, HttpClient.HttpClient> = Effect.gen(
  function* () {
    const client = yield* HttpClient.HttpClient
    const request = HttpClientRequest.get("http://localhost/api/users").pipe(HttpClientRequest.bearerToken(mintAccessToken("admin")))
    const response = yield* client.execute(request)
    if (response.status >= 400) {
      return yield* Effect.fail(new ApiError({ status: response.status, message: `GET /api/users failed with status ${response.status}` }))
    }
    const body = yield* response.json
    return decodeUsersPage(body)
  },
).pipe(Effect.scoped)

describe("runEffect (the TanStack Query bridge) against the real MSW server", () => {
  it("resolves a 200 response decoded through the shared schema", async () => {
    const page = await runEffect(fetchUsersPage)
    expect(page.total).toBe(25)
    expect(page.items).toHaveLength(10)
  })

  it("rejects a 500 with the bare typed ApiError, not a FiberFailure wrapper", async () => {
    server.use(serverErrorOnceOn("/api/users"))
    const failure: unknown = await runEffect(fetchUsersPage).then(
      () => undefined,
      (error: unknown) => error,
    )
    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ _tag: "ApiError", status: 500 })
  })

  it("records unhandled api requests for the afterEach assert (msw#943 spy demo)", async () => {
    await fetch("http://127.0.0.1:9/api/not-mocked").catch(() => undefined)
    expect(readUnhandledRequests()).toEqual(["GET http://127.0.0.1:9/api/not-mocked"])
    clearUnhandledRequests()
  })
})
