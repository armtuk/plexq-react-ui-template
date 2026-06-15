import { describe, expect, it } from "vitest"
import { applyFilter, applySort, paginate, sortDirections } from "~/lib/pagination.ts"

interface Row {
  name: string
  email: string
  age: number
}

const rows: ReadonlyArray<Row> = [
  { name: "Ada Lovelace", email: "ada@example.com", age: 36 },
  { name: "Grace Hopper", email: "grace@example.com", age: 85 },
  { name: "Alan Turing", email: "alan@example.com", age: 41 },
]

describe("applyFilter", () => {
  it("matches case-insensitively across the given keys", () => {
    expect(applyFilter(rows, "GRACE", ["name", "email"]).map((row) => row.name)).toEqual(["Grace Hopper"])
    expect(applyFilter(rows, "alan@example", ["name", "email"]).map((row) => row.name)).toEqual(["Alan Turing"])
  })

  it("returns all items for an empty or whitespace-only query", () => {
    expect(applyFilter(rows, "", ["name"])).toEqual(rows)
    expect(applyFilter(rows, "   ", ["name"])).toEqual(rows)
  })

  it("returns no items when nothing matches", () => {
    expect(applyFilter(rows, "nobody", ["name", "email"])).toEqual([])
  })
})

describe("applySort", () => {
  it("sorts strings ascending and descending without mutating the input", () => {
    const input = [...rows]
    expect(applySort(input, "name", sortDirections.asc).map((row) => row.name)).toEqual(["Ada Lovelace", "Alan Turing", "Grace Hopper"])
    expect(applySort(input, "name", sortDirections.desc).map((row) => row.name)).toEqual(["Grace Hopper", "Alan Turing", "Ada Lovelace"])
    expect(input).toEqual(rows)
  })

  it("sorts numbers numerically, not lexicographically", () => {
    expect(applySort(rows, "age", sortDirections.asc).map((row) => row.age)).toEqual([36, 41, 85])
  })

  it("returns items unchanged when no sort field is given", () => {
    expect(applySort(rows, undefined, sortDirections.asc)).toEqual(rows)
  })
})

describe("paginate", () => {
  it("slices the requested page and reports the unfiltered total", () => {
    const page = paginate(rows, 1, 2)
    expect(page.items.map((row) => row.name)).toEqual(["Ada Lovelace", "Grace Hopper"])
    expect(page).toMatchObject({ page: 1, pageSize: 2, total: 3 })
  })

  it("returns the partial final page", () => {
    expect(paginate(rows, 2, 2).items.map((row) => row.name)).toEqual(["Alan Turing"])
  })

  it("returns an empty page (total preserved) for an out-of-range page", () => {
    const page = paginate(rows, 9, 10)
    expect(page.items).toEqual([])
    expect(page.total).toBe(3)
  })

  it("handles an empty dataset", () => {
    expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pageSize: 10, total: 0 })
  })
})
