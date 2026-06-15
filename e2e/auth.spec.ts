import { expiredTokenOnceOn } from "../src/mocks/scenarios.ts"
import { expect, test } from "./fixtures.ts"

const login = async (page: import("@playwright/test").Page, email: string): Promise<void> => {
  await page.goto("/")
  await page.getByRole("textbox", { name: "Email" }).fill(email)
  await page.getByLabel("Password").fill("Pa55word!")
  await page.getByRole("button", { name: "Sign in" }).click()
}

test("full journey: login → dashboard → admin page → logout → guard bounces back to login", async ({ page }) => {
  await login(page, "admin@example.com")
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByText("25 registered users")).toBeVisible()

  await page.getByRole("link", { name: "Admin" }).click()
  await expect(page.getByRole("heading", { name: "Admin" })).toBeVisible()

  await page.getByRole("button", { name: "Account menu for Ada Lovelace" }).click()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()

  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
})

test("a member sees no Admin nav; a hard /admin visit cannot reuse the in-memory session", async ({ page }) => {
  await login(page, "member@example.com")
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0)

  // A full page load drops the memory-only token by design — the guard demands a fresh
  // login and captures the deep link. (The member→403 denial itself is covered by the
  // browser-mode auth-gating test, which navigates client-side with the session alive.)
  await page.goto("/admin")
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await expect(page).toHaveURL(/redirect=.*admin/)
})

test("an expired token mid-session refreshes transparently — no logout, data still renders", async ({ page, network }) => {
  await login(page, "admin@example.com")
  await expect(page.getByText("25 registered users")).toBeVisible()

  network.use(expiredTokenOnceOn("/api/users"))
  await page.getByRole("button", { name: "Company" }).click()
  await page.getByRole("link", { name: "About" }).click()
  await expect(page.getByRole("heading", { name: "About" })).toBeVisible()
  await page.getByRole("link", { name: "Dashboard" }).click()

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByText("25 registered users")).toBeVisible()
})
