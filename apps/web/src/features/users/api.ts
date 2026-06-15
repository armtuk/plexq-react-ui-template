import { env } from "~/config/env.ts"
import { getJson } from "~/features/auth/service.ts"
import { User } from "~/features/users/schema.ts"
import { runEffect } from "~/lib/runtime.ts"
import { type Paginated, paginated } from "~/lib/schema.ts"

/**
 * Users queries — the canonical queryFn shape (ADR 0002): an Effect built on
 * the authed request layer, bridged into TanStack Query via runEffect. The
 * route loader ensures this data; components consume it with useSuspenseQuery.
 */
// A plain const, not the queryOptions() helper: the helper types queryFn as optional,
// which exactOptionalPropertyTypes rejects when handed to ensureQueryData.
export const usersQueryOptions = {
  queryKey: ["users", { page: 1 }] as const,
  queryFn: async (): Promise<Paginated<User>> => runEffect(getJson(`${env.VITE_API_URL}/users`, paginated(User))),
}
