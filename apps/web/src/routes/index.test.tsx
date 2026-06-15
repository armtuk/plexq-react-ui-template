import axe from "axe-core"
import { Schema } from "effect"
import { delay, HttpResponse, http } from "msw"
import { User } from "~/features/users/schema.ts"
import { paginated } from "~/lib/schema.ts"
import { loginAs } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("renders the dashboard with the authed user-count card at /", async () => {
  loginAs("admin")
  const { screen, router } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect.element(screen.getByText("25 registered users")).toBeVisible()
  expect(router.state.location.pathname).toBe("/")
})

test("the toast demo shows a localized toast announced politely", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await screen.getByRole("button", { name: "Show demo toast" }).click()
  const toast = screen.getByText("Toasts are localized and announced politely.")
  await expect.element(toast).toBeVisible()
  expect(toast.element().closest('[aria-live="polite"]')).not.toBeNull()
})

test("a slow mock response does not block rendering (worker.use override demo)", async ({ worker }) => {
  loginAs("admin")
  worker.use(
    http.get("*/api/users", async () => {
      await delay(300)
      return HttpResponse.json({ items: [], page: 1, pageSize: 10, total: 0 })
    }),
  )
  const pending = fetch("/api/users")
  const { screen } = await renderRoute("/about")
  await expect.element(screen.getByRole("heading", { name: "About" })).toBeVisible()
  const page = Schema.decodeUnknownSync(paginated(User))(await (await pending).json())
  expect(page.total).toBe(0)
})

test("the dashboard inside the shell has no axe violations", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
