import { Either, ParseResult, Schema } from "effect"
import { describe, expect, it } from "vitest"
import { User } from "~/features/users/schema.ts"
import { paginated } from "~/lib/schema.ts"
import userInvalidMissingEmail from "~/mocks/exemplars/user.invalid-missing-email.json"
import userValid from "~/mocks/exemplars/user.valid.json"
import usersPageValid from "~/mocks/exemplars/users.page.valid.json"

describe("User schema (exemplar-driven)", () => {
  it("decodes the valid user exemplar, reviving createdAt into a Date", () => {
    const user = Schema.decodeUnknownSync(User)(userValid)
    expect(user.email).toBe("grace.hopper@example.com")
    expect(user.role).toBe("member")
    expect(user.createdAt).toBeInstanceOf(Date)
  })

  it("decodes the paginated users page exemplar through the shared envelope", () => {
    const page = Schema.decodeUnknownSync(paginated(User))(usersPageValid)
    expect(page.total).toBe(2)
    expect(page.items.map((user) => user.id)).toEqual(["user-admin", "user-7"])
  })

  it("rejects the missing-email exemplar with a ParseError naming the field", () => {
    const result = Schema.decodeUnknownEither(User)(userInvalidMissingEmail, { errors: "all" })
    const messages = Either.match(result, {
      onLeft: (error) => ParseResult.ArrayFormatter.formatErrorSync(error).map((issue) => `${issue.path.join(".")} — ${issue.message}`),
      onRight: () => [],
    })
    expect(messages).toEqual(["email — is missing"])
  })
})
