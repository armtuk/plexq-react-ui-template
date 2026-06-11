# 1. Effect Schema as the contract foundation (replacing Zod v4)

- **Status:** Accepted — 2026-06-11. **Amended in part by [ADR 0002](./0002-effect-httpclient-over-ky.md)** (2026-06-11): §4 no longer retains ky and §5's "no Effect transport" is relaxed to adopt Effect's **HTTP client** (HttpClient/FetchHttpClient) — atoms/RPC/streaming remain not adopted.
- **Supersedes:** the implicit "Zod v4 as the single schema source" choice from the 2026-06-10 planning round (recorded in `.claude/cache/decisions.md`; baked into RUT-86 and RUT-95 acceptance criteria, which must be updated to match this ADR).
- **Deciders:** Alex Turner (advisor + final authority), with analysis support.
- **Scope:** the schema/validation/contract layer only. This ADR does **not** change state management, data fetching, HTTP, forms, routing, or testing.

## Context

This template is web-only, mostly request/response CRUD, and built for apps where **we own the full stack and the contract end-to-end** (not a frontend bolted onto third-party APIs). The original plan picked Zod v4 as the single source of truth for env validation, URL/search state, forms, the nested settings renderer, and mock-API models — a sound mainstream default.

A deep analysis of `pingdotgg/t3code` (a high-signal, full-stack, Effect-v4-beta codebase) changed the calculus. t3code displaced three mainstream tools with Effect, each for a distinct reason; we evaluated whether each reason transfers to *this* template:

| t3code's Effect choice | Why they did it | Transfers to us? |
| --- | --- | --- |
| Effect atoms over **Zustand** | Share state/transport logic across web + desktop + mobile (one `client-runtime` package; mobile has zero Zustand) | **No** — we are web-only. Zustand stays. |
| Effect RPC/Stream over **ky + TanStack Query** | ~11 WebSocket *streaming* RPCs (agent output, terminal PTY, live subscriptions) that request/response HTTP cannot model | **No** — we are mostly CRUD. ky + TanStack Query stay. |
| Effect **Schema** over **Zod** | One schema artifact = TS type + bidirectional validation + RPC contract + HTTP/OpenAPI + SQL codecs + error-as-codec + annotation-driven forms, with no codegen/drift | **Yes** — this is the one benefit that needs neither streaming nor multiple platforms, and owning the full-stack contract is exactly what unlocks it. |

The schema-unification benefit is the one that lands. The decisive, Zod-can't-match capabilities we will actually use:

- **Bidirectional codecs.** Effect Schema both decodes (wire → domain) and *encodes* (domain → wire) from one definition. We need encode for config write-back, request bodies, and any persistence round-trip. Zod `.transform()` is decode-only; the inverse must be hand-written and kept in sync.
- **`transformOrFail` as inline, round-tripping migration.** Versioned/legacy shapes upgrade transparently on decode *and* re-encode correctly — no migration scripts, no drift between read and write.
- **Typed annotations driving the settings renderer.** Effect Schema carries typed annotations (via module augmentation) that a recursive renderer reads to dispatch widgets — strictly better than introspecting Zod internals, which is precisely what the matchfit-ui renderer (the basis for RUT-95) does today.
- **One artifact, many outputs.** As/if the owned backend grows, the same schema feeds the API contract, validation, and (if the server goes Effect) SQL codecs and error types — eliminating the translation layers a Zod + tRPC/OpenAPI + Drizzle stack requires.

For pure client-side field validation in isolation, Zod v4 and Effect Schema are close, and Effect Schema costs more bundle. The justification here is the **owned full-stack contract**, not validation features per se. We adopt with that trade-off explicit.

## Decision

1. **Adopt Effect Schema as the single schema layer**, replacing Zod across: `src/config/env.ts`, TanStack Router `validateSearch`, TanStack Form validators, the RUT-95 recursive settings renderer + its CodeMirror JSON-Schema diagnostics, `@mswjs/data` models, branded ID types, and runtime validation at the ky response boundary.
2. **Use Effect v3 stable** (`effect/Schema`), not the v4 beta. v3 provides everything we need (branded types, transforms, `standardSchemaV1`, `JSONSchema.make`, AST introspection) without beta risk on a load-bearing foundation. Annotation/branding helpers will be wrapped behind thin local modules so a future v3 → v4 move is mechanical. Revisit v4 when it reaches stable (tracking ~late 2026).
3. **Bridge to the rest of the stack via Standard Schema.** `Schema.standardSchemaV1(schema)` slots directly into TanStack Router and TanStack Form with no adapter. Known gotcha: use `Schema.optionalWith`, not `Schema.optional`, to avoid the Standard-Schema type error (TanStack/form#1735).
4. **Keep everything else unchanged:** Zustand (client/UI state), TanStack Query (server-state cache), ky (HTTP), TanStack Form + Router, MSW + @mswjs/data, Base UI, Biome, etc.
5. **Explicitly do NOT adopt** Effect atoms, Effect's `ManagedRuntime`/`Layer` DI, Effect RPC/transport, or OTLP-via-Effect. These solve problems (cross-platform reuse, streaming) this template does not have; adopting them would be cost without benefit. This non-adoption is a deliberate, documented boundary.

## Consequences

**Positive**
- One contract artifact across client and our owned backend; types are derived (`typeof S.Type`), never hand-maintained alongside validators.
- Bidirectional codecs and inline `transformOrFail` migrations remove a class of read/write-drift bugs.
- The settings renderer (RUT-95) gains typed, schema-carried annotations for widget dispatch instead of fragile internal introspection — a better demonstration of "schema-driven forms done right."
- A clean forward path: if the template's apps grow Effect backends, the schema layer already speaks their language.

**Negative / costs**
- **Bundle**: `effect/Schema` + core deps is a meaningful step up from Zod v4 (~5 kB). Justified by the contract story, not validation alone — measured in the spike, reported in the bundle audit (RUT-96).
- **Learning curve**: codecs (decode/encode) and AST introspection are less familiar than Zod; concentrated in the settings renderer.
- **Ecosystem edges**: Zod is the reference Standard Schema implementation; Effect Schema rides the same bridge but has rough edges (e.g. the `optional` type bug above).
- **Migration debt**: a future v3 → v4 move (renames, packaging) is on the horizon; mitigated by wrapping Schema usage behind local helpers.
- **Plan churn**: this reverses the accepted Zod choice. RUT-86 (env) and RUT-95 (settings "One Zod v4 schema…") acceptance criteria must be rewritten; the seeded ADR set and `.claude/cache/decisions.md` updated.

**Neutral**
- This is *not* a step toward a full Effect adoption. The boundary in Decision §5 is firm unless the template's scope changes (multi-platform or real-time), which would reopen the atom/transport questions.

## Alternatives considered

- **Stay on Zod v4** (status quo). Rejected: forfeits the single-contract benefit on a stack where we own both ends — the one place it clearly pays off. Zod would still need companion tools (tRPC/OpenAPI, a separate serializer for encode) to match the surface.
- **Effect v4 beta Schema** (align with t3code's destination; nicer `annotateKey`/`resolveAnnotationsKey` ergonomics for the settings renderer). Deferred: beta churn on a foundation for a mostly-ergonomic gain. Revisit at v4 stable. If the spike shows v3's annotation introspection is unacceptably clunky for RUT-95, this decision is the first thing to flip.
- **Full Effect stack** (Schema + atoms + RPC, à la t3code). Rejected for this template: web-only + CRUD means the atom and transport benefits do not apply. Adopting them would add significant complexity and beta surface for no payoff.

## Validation

A standalone, runnable spike (`spikes/effect-schema-foundation/`) de-risks the integration claims before any story is rewritten: Standard-Schema bridge to Router/Form, the `optionalWith` workaround, bidirectional decode/encode, `JSONSchema.make` for CodeMirror, branded IDs, and a recursive annotation-driven field-model derivation (the RUT-95 mechanism). See its README for results.

## Links

- Analysis: `~/work/opensource/t3code/EFFECT_USAGE_ANALYSIS.md` (whole-repo + web deep dive)
- Research/decisions cache: `.claude/cache/research.md`, `.claude/cache/decisions.md`
- Affected stories: `.agents/plans/react-ui-template/foundation-scaffold.md` (RUT-86), `client-settings-editor.md` (RUT-95), `docs-adrs-hardening.md` (RUT-96)
- Spike: `spikes/effect-schema-foundation/`
