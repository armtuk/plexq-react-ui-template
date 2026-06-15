import { Schema } from "effect"
import { HttpResponse, http } from "msw"
import { User } from "~/features/users/schema.ts"
import { applyFilter, applySort, paginate, type SortDirection, sortDirections } from "~/lib/pagination.ts"
import { paginated } from "~/lib/schema.ts"
import { usersCollection } from "~/mocks/db.ts"
import { errorResponse, requireAuth } from "~/mocks/handlers/respond.ts"

/**
 * GET /api/users?page&pageSize&q&sort&dir and GET /api/users/:id.
 * Handler shape is gather (collection) → compute (pure pagination fns) →
 * persist (encode via the shared schema into the response).
 */
// Paths are origin-agnostic ("*/api/…") so the same handlers match in the browser worker, the node server, and Playwright's page.route.
export const usersHandlers = [
  http.get("*/api/users", ({ request }) => {
    const auth = requireAuth(request)
    if (auth.status === "failure") return auth.response
    const params = readListParams(new URL(request.url).searchParams)
    const rows = usersCollection.all()
    const result = paginate(
      applySort(applyFilter(rows, params.q, ["name", "email"]), params.sort, params.dir),
      params.page,
      params.pageSize,
    )
    return HttpResponse.json(encodeUsersPage(result))
  }),

  http.get("*/api/users/:id", ({ request, params }) => {
    const auth = requireAuth(request)
    if (auth.status === "failure") return auth.response
    const id = String(params.id)
    const user = usersCollection.all().find((user) => user.id === id)
    return user === undefined ? errorResponse(404, `User "${id}" was not found`) : HttpResponse.json(encodeUser(user))
  }),
]

const encodeUsersPage = Schema.encodeSync(paginated(User))
const encodeUser = Schema.encodeSync(User)

interface ListParams {
  page: number
  pageSize: number
  q: string
  sort: keyof User | undefined
  dir: SortDirection
}

const userSortKeys: ReadonlyArray<keyof User> = ["name", "email", "role", "createdAt"]

const readListParams = (params: URLSearchParams): ListParams => ({
  page: positiveIntOr(params.get("page"), 1),
  pageSize: positiveIntOr(params.get("pageSize"), 10),
  q: params.get("q") ?? "",
  sort: userSortKeys.find((key) => key === params.get("sort")),
  dir: params.get("dir") === sortDirections.desc ? sortDirections.desc : sortDirections.asc,
})

const positiveIntOr = (raw: string | null, fallback: number): number => {
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 ? value : fallback
}
