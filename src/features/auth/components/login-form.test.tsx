import axe from "axe-core"
import { delay, http } from "msw"
import { logoutTestSession } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("submitting empty fields shows accessible required errors and blocks the submit", async () => {
  logoutTestSession()
  const { screen, router } = await renderRoute("/login")
  await screen.getByRole("button", { name: "Sign in" }).click()

  await expect.element(screen.getByText("Enter your email.")).toBeVisible()
  await expect.element(screen.getByText("Enter your password.")).toBeVisible()
  const email = screen.getByRole("textbox", { name: "Email" })
  await expect.element(email).toHaveAttribute("aria-invalid", "true")
  expect(email.element().getAttribute("aria-describedby")).toBe("email-error")
  expect(router.state.location.pathname).toBe("/login")
})

test("wrong credentials surface the localized server banner and stay on login", async () => {
  logoutTestSession()
  const { screen, router } = await renderRoute("/login")
  await screen.getByRole("textbox", { name: "Email" }).fill("admin@example.com")
  await screen.getByLabelText("Password").fill("wrong-password")
  await screen.getByRole("button", { name: "Sign in" }).click()

  await expect.element(screen.getByText("Email or password is incorrect.")).toBeVisible()
  expect(router.state.location.pathname).toBe("/login")
})

test("a successful login replays the captured returnTo deep link", async () => {
  logoutTestSession()
  const { screen, router } = await renderRoute("/admin")
  await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible()

  await screen.getByRole("textbox", { name: "Email" }).fill("admin@example.com")
  await screen.getByLabelText("Password").fill("Pa55word!")
  await screen.getByRole("button", { name: "Sign in" }).click()

  await expect.element(screen.getByRole("heading", { name: "Admin" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/admin")
})

test("the submit button shows the pending label while the login request is in flight", async ({ worker }) => {
  logoutTestSession()
  worker.use(
    http.post("*/api/auth/login", async () => {
      await delay(400)
      return undefined
    }),
  )
  const { screen } = await renderRoute("/login")
  await screen.getByRole("textbox", { name: "Email" }).fill("member@example.com")
  await screen.getByLabelText("Password").fill("Pa55word!")
  await screen.getByRole("button", { name: "Sign in" }).click()

  await expect.element(screen.getByRole("button", { name: "Signing in…" })).toBeVisible()
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
})

test("validation errors keep the page axe-clean", async () => {
  logoutTestSession()
  const { screen } = await renderRoute("/login")
  await screen.getByRole("button", { name: "Sign in" }).click()
  await expect.element(screen.getByText("Enter your email.")).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
