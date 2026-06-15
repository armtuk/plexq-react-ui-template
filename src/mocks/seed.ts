import { faker } from "@faker-js/faker"
import type { User } from "~/features/users/schema.ts"
import { usersCollection } from "~/mocks/db.ts"
import { mockApiLog } from "~/mocks/log.ts"

/** The two credential pairs the mock auth endpoints accept — distinct role sets for the RBAC demo (see src/mocks/README.md). */
export const knownLogins = {
  admin: { email: "admin@example.com", password: "Pa55word!" },
  member: { email: "member@example.com", password: "Pa55word!" },
} as const

const seededUserCount = 23

/**
 * Deterministic, idempotent seed: clears the collections, re-seeds faker, and
 * rebuilds the same records on every call — safe to run once per process or
 * once per test. Faker output depends on call order after seeding, so all
 * faker calls stay inside this module.
 */
export const seedDb = async (): Promise<void> => {
  faker.seed(42)
  usersCollection.clear()
  await usersCollection.create({
    id: "user-admin",
    name: "Ada Lovelace",
    email: knownLogins.admin.email,
    role: "admin",
    createdAt: "2026-01-05T09:00:00.000Z",
  })
  await usersCollection.create({
    id: "user-member",
    name: "Grace Hopper",
    email: knownLogins.member.email,
    role: "member",
    createdAt: "2026-01-06T09:00:00.000Z",
  })
  await usersCollection.createMany(seededUserCount, buildSeedUser)
  mockApiLog("info", `Seeded mock db with ${usersCollection.all().length} users (deterministic faker seed 42)`)
}

const buildSeedUser = (index: number): typeof User.Encoded => ({
  id: `user-${index + 1}`,
  name: faker.person.fullName(),
  email: faker.internet.email({ provider: "example.com" }).toLowerCase(),
  role: index % 8 === 0 ? "admin" : "member",
  createdAt: faker.date.between({ from: "2024-01-01T00:00:00.000Z", to: "2026-01-01T00:00:00.000Z" }).toISOString(),
})
