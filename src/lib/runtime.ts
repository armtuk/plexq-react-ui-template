import { FetchHttpClient, type HttpClient } from "@effect/platform"
import { Cause, type Effect, Exit, ManagedRuntime, Schema } from "effect"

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

/**
 * The normalized request error channel. Auth wiring and the full request layer
 * land in auth-core-gating (RUT-89); this placeholder fixes the error contract.
 */
export class ApiError extends Schema.TaggedError<ApiError>()("ApiError", {
  status: Schema.Number,
  message: Schema.String,
}) {}
