import { create } from "zustand"
import type { Session } from "~/features/auth/schema.ts"
import type { UserRole } from "~/features/users/schema.ts"

export interface AuthStore {
  session: Session | null
  setSession: (session: Session) => void
  clearSession: () => void
}

/**
 * The in-memory session holder — the single source of truth for the current
 * session. Deliberately NOT persisted: the access token never touches
 * localStorage (OWASP); a reload starts unauthenticated and goes via login.
 * Readable outside React (getState) for the router guard and the Effect
 * service, and via the hook for reactive chrome.
 */
export const useAuthStore = create<AuthStore>()((set) => ({
  session: null,
  setSession: (session: Session): void => {
    set({ session })
  },
  clearSession: (): void => {
    set({ session: null })
  },
}))

export const rolesOf = (session: Session | null): ReadonlyArray<UserRole> => (session === null ? [] : [session.user.role])
