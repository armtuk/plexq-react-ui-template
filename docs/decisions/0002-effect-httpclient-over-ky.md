# 2. Effect HttpClient over ky (keeping TanStack Query)

- **Status:** Accepted — 2026-06-11
- **Amends:** [ADR 0001](./0001-effect-schema-as-contract-foundation.md) §4 (which retained ky) and §5 (which declined Effect transport). This ADR adopts Effect's **HTTP client** only. Effect **atoms/reactivity** and **RPC/streaming** remain explicitly *not* adopted — we move from "minimal" to "medium" Effect adoption, not "full."
- **Deciders:** Alex Turner.
- **Scope:** the HTTP client and its auth/refresh plumbing. State management (Zustand) and the server-state cache (TanStack Query) are unchanged.

## Context

ADR 0001 adopted Effect Schema as the single contract artifact and kept ky as the HTTP client, with `Schema.decode` applied at the fetch boundary. In practice that leaves a seam: ky owns the request, then a separate step decodes the body. Effect's HTTP client (on **v3 stable** this is `@effect/platform`: `HttpClient` + `FetchHttpClient` + `HttpClientResponse` — *not* the v4-only `effect/unstable/http` path) closes the seam — it decodes/encodes bodies with the **same Effect Schemas** in the request pipeline (`HttpClientResponse.schemaBodyJson(MySchema)`), so the contract artifact extends all the way through the wire. `@effect/platform` is a new (small) dependency, but `effect` itself is already present.

We own the full-stack contract, so a request layer that speaks the contract Schemas natively is the natural completion of the ADR 0001 bet. We are still a web-only, mostly-CRUD SPA, so we are **not** adopting Effect's reactivity (atoms) or RPC/streaming — TanStack Query remains the right server-state cache.

## Decision

1. **Replace ky with Effect `HttpClient`** (`@effect/platform`). Use `FetchHttpClient` provided through an app **`ManagedRuntime`** in `src/lib/runtime.ts`. This is the first place the Effect *runtime* (not just Schema) enters the app.
2. **Decode/encode at the request layer** with the shared Effect Schemas (`HttpClientResponse.schemaBodyJson`, request-body encode), so wire validation and types come from the same artifact as forms/router/settings.
3. **Keep TanStack Query as the server-state cache.** `queryFn`/`mutationFn` run the request effect via the `runEffect` helper. Query owns caching, dedup, retry, `invalidateQueries`, and `queryCache.onError`; Effect owns the request + decode + typed error channel. The helper runs via `runPromiseExit` and `Cause.squash`-es failures so Query's `onError` receives the **bare typed error** (e.g. `ApiError`), not Effect's `FiberFailure` wrapper — see the spike finding below. (Small hand-rolled helper, no `effect-query` dependency.)
4. **Auth as an Effect `AuthService` layer.** Bearer-token attach + single-flight 401 refresh (a `Semaphore` gates refresh; concurrent 401s await one `Deferred`), replacing ky's `beforeRequest`/`afterResponse` hooks. Refresh failure clears the session and redirects to login with a session-expired toast. A normalized, typed `ApiError` (a `Schema.TaggedError`) is the error channel, surfaced to Query's `onError`.
5. **Still NOT adopted:** Effect atoms/`effect/unstable/reactivity`, RPC/streaming, and Effect-as-the-state-layer. Zustand (client/UI state) and TanStack Query (server cache) stay. This bounds us at "medium" adoption.

## Consequences

**Positive**
- One contract artifact now extends to the HTTP boundary — no ky-then-`Schema.decode` seam; request/response shapes and the form/router/settings schemas are literally the same values.
- Typed error channels through requests (`ApiError` as a tagged Schema), exhaustively handled.
- No new top-level dependency (`effect` already present).
- Clean on-ramp if streaming or atoms are ever needed later (the runtime already exists).

**Negative / costs**
- Pulls `ManagedRuntime`/`Layer`/`Context` into the app — the minimal→medium jump; a larger Effect surface for a contributor to learn than "Schema as a validation lib."
- `queryFn` now bridges two async models (Query's lifecycle wrapping a `runtime.runPromise`). It's a documented ~30-line helper, but it is a seam of its own.
- The single-flight 401 refresh as a `Semaphore`/`Deferred` `AuthService` is more machinery than ky's hooks (the trade is type-safety + composability for line count).
- Slightly more bundle/Effect surface than ky.

**Neutral**
- TanStack Query and Zustand are unchanged; this is not a step toward Effect-native state.

## Alternatives considered

- **Keep ky** (ADR 0001 status quo). Rejected: leaves the request/decode seam and stops the contract artifact at the boundary. Reasonable, but having paid for `effect` already, the marginal cost of HttpClient is low and the coherence gain is real.
- **Drop TanStack Query too, go atoms/`AsyncResult`.** Rejected: that is the "full" adoption ADR 0001 declined for a web-only CRUD app — larger surface and leans on `effect/unstable/reactivity`. Query remains the better cache here.

## Validation

The `spikes/effect-schema-foundation/` spike now covers this end (19 tests + clean typecheck on `effect@3.21.3` / `@effect/platform@0.96.1`):

- `FetchHttpClient` + `HttpClientResponse.schemaBodyJson` against the MSW node server — 200 decodes into the `User` schema, non-2xx maps to the typed `ApiError`, a malformed body surfaces a decode failure.
- The `queryFn = runEffect(effect)` bridge — TanStack Query (`@tanstack/query-core`) runs and caches the decoded value, and a failing effect rejects the `queryFn`.
- Single-flight 401 refresh — 5 concurrent callers coalesce to exactly one refresh (Semaphore + stale-token check).

Two findings folded back into this ADR:

1. **v3 import path is `@effect/platform`**, not `effect/unstable/http` (the latter is v4/effect-smol only). Corrected throughout.
2. **`runPromise` rejects with a `FiberFailure` wrapper.** The `runEffect` bridge uses `runPromiseExit` + `Cause.squash` so Query's `onError` sees the bare `ApiError`. RUT-86's `runEffect` helper must do this.

## Links

- [ADR 0001](./0001-effect-schema-as-contract-foundation.md) (amended here)
- Research cache `.claude/cache/research.md` (Effect-in-React deep dive: "FetchHttpClient replaces ky; 401 single-flight via Semaphore/Deferred in AuthService; queryFn = runtime.runPromise")
- Affected stories: RUT-86 (`foundation-scaffold.md` — app runtime + FetchHttpClient), RUT-89 (`auth-core-gating.md` — AuthService + 401 refresh)
