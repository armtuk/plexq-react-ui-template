# src/features/auth/

Auth core (ADR 0008): mock-JWT adapter, in-memory session, single-flight 401 refresh.

```text
login page ──▶ auth.login (auth.ts) ──▶ mockJwtAdapter ──▶ POST /api/auth/login (MSW)
                    │                                            │
                    ▼                                            ▼
            store.setSession ◀──────────────── Session { accessToken, refreshToken, user }

request ──▶ getJson/authedRequest (service.ts) ── bearer from store ──▶ API
                    │ 401?
                    ▼
        refreshIfStale: Semaphore(1) ── token already rotated? skip : POST /auth/refresh
                    │ success: setSession + retry once          │ failure
                    ▼                                            ▼
                 response                     clearSession + sessionExpired handler
                                              (router.tsx: toast + redirect to /login)
```

- `jwt.ts` — pure mock-JWT codec (claims: `sub`, `email`, `role`, `generation`, `exp`).
- `store.ts` — THE in-memory session (never persisted; reload = login again).
- `adapter.ts` / `mock-jwt-adapter.ts` — the pluggable boundary (`docs/auth-adapters.md`).
- `service.ts` — authed request layer + single-flight refresh; **the sanctioned
  cross-feature import**: every feature's API module builds on `getJson`.
- `auth.ts` — the stable router-context object (guards call `ensureSession`/`hasRole`).
- Guards live in `src/routes/_authenticated.tsx` (session) and
  `src/routes/_authenticated/_admin.tsx` (role) — auth → data → render is structural.
