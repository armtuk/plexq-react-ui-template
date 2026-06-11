import { afterAll, afterEach, beforeAll, expect } from "vitest"
import { seedDb } from "~/mocks/seed.ts"
import { server } from "~/mocks/server.ts"
import { clearUnhandledRequests, readUnhandledRequests, recordUnhandledRequest } from "~/test/msw-unhandled.ts"

beforeAll(async () => {
  await seedDb()
  server.listen({ onUnhandledRequest: (request) => recordUnhandledRequest(`${request.method} ${request.url}`) })
})

afterEach(() => {
  const missed = readUnhandledRequests()
  clearUnhandledRequests()
  server.resetHandlers()
  expect(missed, "MSW received requests with no matching handler (msw#943 spy-assert)").toEqual([])
})

afterAll(() => {
  server.close()
})
