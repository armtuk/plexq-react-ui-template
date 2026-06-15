import "reflect-metadata"
import type { INestApplication } from "@nestjs/common"
import { Test } from "@nestjs/testing"
import { EffectValidationPipe } from "@plexq/effect-schema-validation"
import request from "supertest"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { AppModule } from "../app.module.ts"

/**
 * End-to-end proof that EffectValidationPipe gates the real request pipeline:
 * a valid body is decoded (defaults applied) before the handler runs, and an
 * invalid body is rejected with a 400 carrying one message per schema issue.
 */
describe("CatsController (e2e)", () => {
  let app: INestApplication

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.useGlobalPipes(new EffectValidationPipe())
    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  it("decodes a valid body, applies the breed default, and persists (201)", async () => {
    const response = await request(app.getHttpServer()).post("/cats").send({ name: "Tom", age: 3 })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({ id: 1, name: "Tom", age: 3, breed: "unknown" })
  })

  it("rejects an invalid body with 400 and one formatted message per issue", async () => {
    const response = await request(app.getHttpServer()).post("/cats").send({ name: "", age: 1.5 })

    expect(response.status).toBe(400)
    expect(response.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/^name:/), expect.stringMatching(/^age:/)]))
  })

  it("strips excess keys before the body reaches the handler", async () => {
    const response = await request(app.getHttpServer()).post("/cats").send({ name: "Felix", age: 2, breed: "siamese", clawCount: 18 })

    expect(response.status).toBe(201)
    expect(response.body).not.toHaveProperty("clawCount")
  })
})
