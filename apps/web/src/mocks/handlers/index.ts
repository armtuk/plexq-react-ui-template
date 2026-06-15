import type { RequestHandler } from "msw"
import { authHandlers } from "~/mocks/handlers/auth.ts"
import { usersHandlers } from "~/mocks/handlers/users.ts"

/** The full mock API. Dev scenario interception is applied at worker boot (src/mocks/browser.ts), not in this static tree. */
export const handlers: Array<RequestHandler> = [...usersHandlers, ...authHandlers]
