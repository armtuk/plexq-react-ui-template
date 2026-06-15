import type { AuthContext } from "~/features/auth/adapter.ts"
import { decodeMockJwt, isTokenFresh } from "~/features/auth/jwt.ts"
import { mockJwtAdapter } from "~/features/auth/mock-jwt-adapter.ts"
import type { LoginRequest } from "~/features/auth/schema.ts"
import { refreshIfStale } from "~/features/auth/service.ts"
import { rolesOf, useAuthStore } from "~/features/auth/store.ts"
import type { UserRole } from "~/features/users/schema.ts"
import { runEffect } from "~/lib/runtime.ts"

/**
 * The router-facing auth singleton — ONE stable object placed in router
 * context, always reading live store state (no stale context snapshots, no
 * RouterProvider re-render wiring). Call sites run router.invalidate() after
 * login/logout so beforeLoad guards re-evaluate.
 */
export const auth: AuthContext = {
  isAuthenticated: (): boolean => sessionIsFresh(),

  hasRole: (role: UserRole): boolean => rolesOf(useAuthStore.getState().session).includes(role),

  /** Guard entry: fresh session answers in-memory (hover-preload safe); an expired one attempts a refresh. */
  ensureSession: async (): Promise<boolean> => {
    const session = useAuthStore.getState().session
    if (session === null) return false
    if (sessionIsFresh()) return true
    return runEffect(refreshIfStale(session.accessToken)).then(
      () => true,
      () => false,
    )
  },

  login: async (credentials: LoginRequest): Promise<void> => {
    const session = await mockJwtAdapter.login(credentials)
    useAuthStore.getState().setSession(session)
  },

  logout: async (): Promise<void> => {
    await mockJwtAdapter.logout()
    useAuthStore.getState().clearSession()
  },
}

const sessionIsFresh = (): boolean => {
  const session = useAuthStore.getState().session
  if (session === null) return false
  const claims = decodeMockJwt(session.accessToken)
  return claims !== undefined && isTokenFresh(claims, Date.now())
}
