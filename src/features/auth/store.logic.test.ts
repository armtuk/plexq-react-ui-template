import { describe, expect, it } from "vitest"
import { rolesOf, useAuthStore } from "~/features/auth/store.ts"
import { buildTestSession } from "~/test/auth.ts"

describe("auth store", () => {
  it("starts unauthenticated and setSession makes the session current", () => {
    useAuthStore.getState().clearSession()
    expect(useAuthStore.getState().session).toBeNull()
    const session = buildTestSession("admin")
    useAuthStore.getState().setSession(session)
    expect(useAuthStore.getState().session).toBe(session)
  })

  it("clearSession drops the session (logout / refresh failure path)", () => {
    useAuthStore.getState().setSession(buildTestSession("member"))
    useAuthStore.getState().clearSession()
    expect(useAuthStore.getState().session).toBeNull()
  })
})

describe("rolesOf", () => {
  it("maps a session to its role set", () => {
    expect(rolesOf(buildTestSession("admin"))).toEqual(["admin"])
    expect(rolesOf(buildTestSession("member"))).toEqual(["member"])
  })

  it("maps no session to no roles", () => {
    expect(rolesOf(null)).toEqual([])
  })
})
