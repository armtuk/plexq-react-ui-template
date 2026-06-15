import { HttpClient, HttpClientRequest, HttpClientResponse } from "@effect/platform"
import { Effect } from "effect"
import { env } from "~/config/env.ts"
import { type LoginRequest, Session } from "~/features/auth/schema.ts"
import { type ApiError, apiErrorFromResponse, toApiError } from "~/lib/runtime.ts"

/**
 * Auth endpoint effects — the only requests that legitimately run WITHOUT a
 * bearer (login mints the first session; refresh presents its own token).
 * Every failure is normalized to ApiError so callers see one error channel.
 */

export const loginEffect = (credentials: LoginRequest): Effect.Effect<Session, ApiError, HttpClient.HttpClient> =>
  postForSession("/auth/login", credentials)

export const refreshEffect = (refreshToken: string): Effect.Effect<Session, ApiError, HttpClient.HttpClient> =>
  postForSession("/auth/refresh", { refreshToken })

const postForSession = (path: string, body: object): Effect.Effect<Session, ApiError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient
    const request = HttpClientRequest.post(`${env.VITE_API_URL}${path}`).pipe(HttpClientRequest.bodyUnsafeJson(body))
    const response = yield* client.execute(request)
    if (response.status >= 400) return yield* apiErrorFromResponse(response)
    return yield* HttpClientResponse.schemaBodyJson(Session)(response)
  }).pipe(
    Effect.scoped,
    Effect.catchAll((error) => Effect.fail(toApiError(error))),
  )
