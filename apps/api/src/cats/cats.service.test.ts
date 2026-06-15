import { NotFoundException } from "@nestjs/common"
import { describe, expect, it } from "vitest"
import { CatsService } from "./cats.service.ts"

describe("CatsService", () => {
  it("assigns incrementing ids and stores created cats", () => {
    const service = new CatsService()
    const first = service.create({ name: "Tom", age: 3, breed: "tabby" })
    const second = service.create({ name: "Jerry", age: 1, breed: "unknown" })

    expect(first.id).toBe(1)
    expect(second.id).toBe(2)
    expect(service.findAll()).toHaveLength(2)
  })

  it("throws NotFoundException for an unknown id", () => {
    const service = new CatsService()
    expect(() => service.findOne(99)).toThrow(NotFoundException)
  })
})
