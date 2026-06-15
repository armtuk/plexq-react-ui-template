import type { AuthAdapter } from "~/features/auth/adapter.ts"
import { loginEffect, refreshEffect } from "~/features/auth/api.ts"
import type { LoginRequest, Session } from "~/features/auth/schema.ts"
import { runEffect } from "~/lib/runtime.ts"

/** The shipped AuthAdapter: mock-JWT endpoints over the app runtime (ADR 0008). Logout is client-side only — tokens are stateless. */
export const mockJwtAdapter: AuthAdapter = {
  login: async (credentials: LoginRequest): Promise<Session> => runEffect(loginEffect(credentials)),
  refresh: async (refreshToken: string): Promise<Session> => runEffect(refreshEffect(refreshToken)),
  logout: async (): Promise<void> => {},
}
