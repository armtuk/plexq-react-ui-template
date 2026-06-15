import { Schema } from "effect"
import { delay, HttpResponse, http, type RequestHandler } from "msw"
import { User } from "~/features/users/schema.ts"
import { paginated } from "~/lib/schema.ts"
import { errorResponse } from "~/mocks/handlers/respond.ts"

/**
 * Sad-path scenarios, selectable two ways:
 * - dev: `localStorage.setItem("msw:scenario", "<name>")` + reload — the dev
 *   worker boot applies `scenarioHandlerFor(activeScenario())` via worker.use.
 *   (Not a static catch-all prepend: a handler that matches every /api request
 *   would mask MSW's unhandled-request detection, which the test suites assert.)
 * - tests: per-test overrides via `server.use(...)`/`worker.use(...)` using
 *   the exported helpers (the 401-retry case needs `{ once: true }`).
 */

export const scenarioNames = { error: "error", slow: "slow", empty: "empty", expiredToken: "expired-token" } as const
export type ScenarioName = (typeof scenarioNames)[keyof typeof scenarioNames]

export const scenarioStorageKey = "msw:scenario"

type ScenarioResponder = (request: Request) => Response | undefined | Promise<Response | undefined>

export const scenarios: Record<ScenarioName, ScenarioResponder> = {
  error: () => serverErrorResponse(),
  slow: async () => {
    await delay(2000)
    return undefined
  },
  empty: (request) => (isUsersListRequest(request) ? emptyUsersPageResponse() : undefined),
  "expired-token": (request) => (isAuthRequest(request) ? undefined : expiredTokenResponse()),
}

/** Catch-all for one scenario — applied at dev-worker boot via worker.use when that scenario is selected. */
export const scenarioHandlerFor = (name: ScenarioName): RequestHandler =>
  http.all("*/api/*", async ({ request }) => scenarios[name](request))

/** Reads the dev scenario toggle; undefined when unset or not a known scenario name. */
export const activeScenario = (): ScenarioName | undefined => {
  const raw = readScenarioFromStorage()
  return scenarioValues.find((name) => name === raw)
}

// Override helpers take app paths ("/api/users") and match them origin-agnostically, same as the handler tree.
export const serverErrorOnceOn = (path: string): RequestHandler => http.all(`*${path}`, () => serverErrorResponse(), { once: true })

export const expiredTokenOnceOn = (path: string): RequestHandler => http.all(`*${path}`, () => expiredTokenResponse(), { once: true })

export const emptyUsersPageOn = (path: string): RequestHandler => http.get(`*${path}`, () => emptyUsersPageResponse())

const serverErrorResponse = (): Response => errorResponse(500, 'Scenario "error": simulated internal server error')

const expiredTokenResponse = (): Response => errorResponse(401, 'Scenario "expired-token": the access token has expired')

const emptyUsersPageResponse = (): Response => HttpResponse.json(encodeEmptyUsersPage({ items: [], page: 1, pageSize: 10, total: 0 }))

const encodeEmptyUsersPage = Schema.encodeSync(paginated(User))

const scenarioValues = Object.values(scenarioNames)

// globalThis lookup keeps this module type-safe in node (vitest unit project, Playwright), where the DOM lib is absent.
const readScenarioFromStorage = (): string | null => {
  const storage = (globalThis as { localStorage?: { getItem: (key: string) => string | null } }).localStorage
  return storage === undefined ? null : storage.getItem(scenarioStorageKey)
}

const isUsersListRequest = (request: Request): boolean => request.method === "GET" && new URL(request.url).pathname === "/api/users"

const isAuthRequest = (request: Request): boolean => new URL(request.url).pathname.startsWith("/api/auth")
