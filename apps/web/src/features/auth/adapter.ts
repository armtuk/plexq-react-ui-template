import type { LoginRequest, Session } from "~/features/auth/schema.ts"
import type { UserRole } from "~/features/users/schema.ts"

/**
 * The pluggable auth boundary (ADR 0008). The mock-JWT adapter is the only
 * shipped implementation; Clerk and generic-OIDC mappings onto this surface
 * are documented in docs/auth-adapters.md, not wired.
 */
export interface AuthAdapter {
  login: (credentials: LoginRequest) => Promise<Session>
  refresh: (refreshToken: string) => Promise<Session>
  logout: () => Promise<void>
}

/** What the router context carries — everything beforeLoad guards, RBAC layouts, and chrome need. */
export interface AuthContext {
  isAuthenticated: () => boolean
  hasRole: (role: UserRole) => boolean
  ensureSession: () => Promise<boolean>
  login: (credentials: LoginRequest) => Promise<void>
  logout: () => Promise<void>
}
