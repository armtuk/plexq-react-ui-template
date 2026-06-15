import { FetchHttpClient, type HttpClient, type HttpClientResponse } from "@effect/platform"
import { Cause, Effect, Exit, ManagedRuntime, Schema } from "effect"

/**
 * The app runtime (ADR 0002): FetchHttpClient provides HttpClient over global
 * fetch. This is the single place the Effect runtime enters the app.
 */
export const appRuntime = ManagedRuntime.make(FetchHttpClient.layer)

/**
 * Bridge for TanStack Query: `queryFn: () => runEffect(someRequestEffect)`.
 * Runs via runPromiseExit + Cause.squash so Query's `onError` receives the bare
 * typed error (e.g. ApiError), not Effect's FiberFailure wrapper.
 */
export const runEffect = async <A, E>(effect: Effect.Effect<A, E, HttpClient.HttpClient>): Promise<A> => {
  const exit = await appRuntime.runPromiseExit(effect)
  if (Exit.isSuccess(exit)) return exit.value
  throw Cause.squash(exit.cause)
}

/** The normalized request error channel — every request failure surfaces as one of these. */
export class ApiError extends Schema.TaggedError<ApiError>()("ApiError", {
  status: Schema.Number,
  message: Schema.String,
}) {}

const ErrorBody = Schema.Struct({ status: Schema.Number, message: Schema.String })

/** Fails with the response body decoded into ApiError; unreadable bodies fall back to the status line. */
export const apiErrorFromResponse = (response: HttpClientResponse.HttpClientResponse): Effect.Effect<never, ApiError> =>
  response.json.pipe(
    Effect.flatMap(Schema.decodeUnknown(ErrorBody)),
    Effect.map((body) => new ApiError(body)),
    Effect.catchAll(() =>
      Effect.succeed(new ApiError({ status: response.status, message: `Request failed with status ${response.status}` })),
    ),
    Effect.flatMap(Effect.fail),
  )

/** Collapses transport/decode errors into the normalized channel; ApiError passes through untouched. */
export const toApiError = (error: unknown): ApiError =>
  error instanceof ApiError ? error : new ApiError({ status: 0, message: error instanceof Error ? error.message : String(error) })
