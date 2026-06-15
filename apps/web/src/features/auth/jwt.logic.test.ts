import { describe, expect, it } from "vitest"
import { accessTokenTtlSeconds, decodeMockJwt, encodeMockJwt, isTokenFresh, type MockJwtClaims } from "~/features/auth/jwt.ts"

const claims: MockJwtClaims = {
  sub: "user-admin",
  email: "admin@example.com",
  role: "admin",
  generation: 1,
  exp: Math.floor(Date.now() / 1000) + accessTokenTtlSeconds,
}

describe("encodeMockJwt / decodeMockJwt", () => {
  it("round-trips claims through a JWT-shaped token", () => {
    const token = encodeMockJwt(claims)
    expect(token.split(".")).toHaveLength(3)
    expect(decodeMockJwt(token)).toEqual(claims)
  })

  it("rejects a token with a tampered payload", () => {
    const [header = "", , signature = ""] = encodeMockJwt(claims).split(".")
    expect(decodeMockJwt(`${header}.${btoa('{"role":"admin"}')}.${signature}`)).toBeUndefined()
  })

  it("rejects a token whose signature marker is wrong", () => {
    const [header = "", payload = ""] = encodeMockJwt(claims).split(".")
    expect(decodeMockJwt(`${header}.${payload}.forged`)).toBeUndefined()
  })

  it("rejects garbage that is not a JWT at all", () => {
    expect(decodeMockJwt("mock-access-1")).toBeUndefined()
    expect(decodeMockJwt("")).toBeUndefined()
    expect(decodeMockJwt("a.b")).toBeUndefined()
    expect(decodeMockJwt("not!base64.??.mock-signature")).toBeUndefined()
  })

  it("rejects a payload that decodes but fails the claims schema", () => {
    const [header = "", , signature = ""] = encodeMockJwt(claims).split(".")
    const wrongShape = btoa(JSON.stringify({ sub: "x", email: "x@x", role: "superuser", generation: 1, exp: 1 }))
    expect(decodeMockJwt(`${header}.${wrongShape}.${signature}`)).toBeUndefined()
  })
})

describe("isTokenFresh", () => {
  it("is fresh strictly before the exp instant", () => {
    expect(isTokenFresh(claims, (claims.exp - 1) * 1000)).toBe(true)
  })

  it("is stale at and after the exp instant", () => {
    expect(isTokenFresh(claims, claims.exp * 1000)).toBe(false)
    expect(isTokenFresh(claims, (claims.exp + 60) * 1000)).toBe(false)
  })
})
