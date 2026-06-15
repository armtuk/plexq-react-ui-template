# Integrating a real auth provider

The template ships one `AuthAdapter` implementation (mock JWT). This guide maps real
providers onto the same boundary (`src/features/auth/adapter.ts`):

```ts
interface AuthAdapter {
  login: (credentials: LoginRequest) => Promise<Session>
  refresh: (refreshToken: string) => Promise<Session>
  logout: () => Promise<void>
}
```

> **⚠ Production difference, read this first.** The mock returns the refresh token in the
> response body and holds it in memory, because a service worker cannot set cookies. In
> production, **the refresh token belongs in an httpOnly, Secure, SameSite cookie set by
> your auth server** — JavaScript must never see it. A real adapter's `refresh` ignores
> its `refreshToken` argument and calls the refresh endpoint with
> `credentials: "include"` (set `FetchHttpClient.RequestInit` via a Layer, see ADR 0002).
> Only the short-lived access token stays in memory; that part the template already does
> correctly.

## Generic OIDC (oidc-spa / react-oidc-context)

- `login` → redirect to the authorization endpoint (code + PKCE); the callback route
  exchanges the code and resolves a `Session` (map `id_token`/`access_token` + profile
  claims onto `Session`).
- `refresh` → silent renew (refresh-token grant over the httpOnly cookie, or iframe
  `prompt=none`). Wire the library's renew callback to `useAuthStore.setSession`.
- `logout` → RP-initiated logout URL, then `clearSession`.
- Roles: map your `roles`/`groups` claim to `UserRole` at decode time — keep the
  `Session` schema the single source of truth.
- Token freshness: replace `decodeMockJwt`-based checks in `auth.ts` with the library's
  `expires_at`; everything downstream (guards, single-flight) is shape-agnostic.

## Clerk

- Mount `ClerkProvider` outside the router; `login` → `signIn.create(...)` or a Clerk
  component page; map `useUser()`/`session.getToken()` onto `Session`.
- `refresh` → `session.getToken({ skipCache: true })` — Clerk rotates internally; the
  single-flight wrapper still prevents thundering herds on 401 bursts.
- `logout` → `signOut()` then `clearSession`.
- Roles: Clerk `publicMetadata.role` or organization roles → `UserRole`.

## What stays untouched

The `_authenticated`/`_admin` guards, nav role-filtering, the single-flight retry, the
session store, and every test keep working against the `AuthAdapter` + `Session` shapes —
that boundary is the point (ADR 0008).
