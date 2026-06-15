import { HttpClient, HttpClientRequest, HttpClientResponse } from "@effect/platform"
import { Effect, type Schema, type Scope } from "effect"
import { refreshEffect } from "~/features/auth/api.ts"
import { useAuthStore } from "~/features/auth/store.ts"
import { ApiError, apiErrorFromResponse, toApiError } from "~/lib/runtime.ts"

/**
 * The authed request layer (ADR 0002 / 0008): attaches the bearer from the
 * session store and, on a 401, performs a SINGLE-FLIGHT refresh. The semaphore
 * admits one fiber at a time and the winner re-checks the store first — fibers
 * that queued behind an in-flight refresh find the already-rotated token and
 * skip the network entirely, so N concurrent 401s cost exactly one refresh.
 * The failed request is retried at most once (a second 401 fails outright).
 */

/** GET `url`, decode the body with `schema` — the building block for every authed queryFn. */
export const getJson = <A, I>(url: string, schema: Schema.Schema<A, I, never>): Effect.Effect<A, ApiError, HttpClient.HttpClient> =>
  Effect.gen(function* () {
    const response = yield* authedRequest(HttpClientRequest.get(url))
    if (response.status >= 400) return yield* apiErrorFromResponse(response)
    return yield* HttpClientResponse.schemaBodyJson(schema)(response)
  }).pipe(
    Effect.scoped,
    Effect.catchAll((error) => Effect.fail(toApiError(error))),
  )

export const authedRequest = (
  request: HttpClientRequest.HttpClientRequest,
): Effect.Effect<HttpClientResponse.HttpClientResponse, ApiError, HttpClient.HttpClient | Scope.Scope> =>
  Effect.gen(function* () {
    const token = currentAccessToken()
    const response = yield* execute(request, token)
    if (response.status !== 401) return response
    yield* refreshIfStale(token)
    return yield* execute(request, currentAccessToken())
  })

export const refreshIfStale = (staleToken: string | undefined): Effect.Effect<void, ApiError, HttpClient.HttpClient> =>
  refreshSemaphore.withPermits(1)(
    Effect.gen(function* () {
      const session = useAuthStore.getState().session
      if (session === null) return yield* Effect.fail(new ApiError({ status: 401, message: "Not authenticated" }))
      if (session.accessToken !== staleToken) return
      const refreshed = yield* refreshEffect(session.refreshToken).pipe(Effect.catchAll(failExpired))
      useAuthStore.getState().setSession(refreshed)
    }),
  )

/** Registered by router.tsx once the router exists — keeps service → router import-cycle-free. */
export const setSessionExpiredHandler = (handler: (() => void) | undefined): void => {
  sessionExpiredHandler = handler
}

const refreshSemaphore = Effect.runSync(Effect.makeSemaphore(1))

let sessionExpiredHandler: (() => void) | undefined

const currentAccessToken = (): string | undefined => useAuthStore.getState().session?.accessToken

const execute = (
  request: HttpClientRequest.HttpClientRequest,
  token: string | undefined,
): Effect.Effect<HttpClientResponse.HttpClientResponse, ApiError, HttpClient.HttpClient | Scope.Scope> =>
  Effect.gen(function* () {
    const client = yield* HttpClient.HttpClient
    const authed = token === undefined ? request : HttpClientRequest.bearerToken(token)(request)
    return yield* client.execute(authed).pipe(Effect.catchAll((error) => Effect.fail(toApiError(error))))
  })

const failExpired = (error: ApiError): Effect.Effect<never, ApiError> =>
  Effect.sync(() => {
    useAuthStore.getState().clearSession()
    sessionExpiredHandler?.()
  }).pipe(Effect.flatMap(() => Effect.fail(error)))
