import axe from "axe-core"
import { Schema } from "effect"
import { delay, HttpResponse, http } from "msw"
import { User } from "~/features/users/schema.ts"
import { paginated } from "~/lib/schema.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("renders the app name heading at /", async () => {
  const { screen, router } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "plexq-template" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/")
})

test("a slow mock response does not block rendering (worker.use override demo)", async ({ worker }) => {
  worker.use(
    http.get("*/api/users", async () => {
      await delay(300)
      return HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 })
    }),
  )
  const pending = fetch("/api/users")
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "plexq-template" })).toBeVisible()
  const page = Schema.decodeUnknownSync(paginated(User))(await (await pending).json())
  expect(page.total).toBe(0)
})

test("the index page has no axe violations", async () => {
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "plexq-template" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
