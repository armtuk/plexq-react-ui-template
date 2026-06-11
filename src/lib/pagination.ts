import type { Paginated } from "~/lib/schema.ts"

/**
 * Pure compute helpers for server-style list endpoints (filter → sort → page).
 * Handlers gather rows from the mock db, pipe them through these, and encode
 * the result with the `paginated()` envelope schema.
 */

export const sortDirections = { asc: "asc", desc: "desc" } as const
export type SortDirection = (typeof sortDirections)[keyof typeof sortDirections]

export const applyFilter = <A>(items: ReadonlyArray<A>, q: string, keys: ReadonlyArray<keyof A>): ReadonlyArray<A> => {
  const needle = q.trim().toLowerCase()
  if (needle === "") return items
  return items.filter((item) => keys.some((key) => String(item[key]).toLowerCase().includes(needle)))
}

export const applySort = <A>(items: ReadonlyArray<A>, field: keyof A | undefined, dir: SortDirection): ReadonlyArray<A> => {
  if (field === undefined) return items
  const multiplier = directionMultipliers[dir]
  return items.toSorted((a, b) => multiplier * compareValues(a[field], b[field]))
}

export const paginate = <A>(items: ReadonlyArray<A>, page: number, pageSize: number): Paginated<A> => ({
  items: items.slice((page - 1) * pageSize, page * pageSize),
  page,
  pageSize,
  total: items.length,
})

const directionMultipliers: Record<SortDirection, number> = { asc: 1, desc: -1 }

const compareValues = (a: unknown, b: unknown): number => {
  if (typeof a === "number" && typeof b === "number") return a - b
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  return String(a).localeCompare(String(b))
}
