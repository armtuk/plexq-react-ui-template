import { expectNoA11yViolations } from "./axe.ts"
import { expect, test } from "./fixtures.ts"

test("boots gated: / redirects to login, signing in lands on the dashboard, both screens axe-clean", async ({ page }, testInfo) => {
  await page.goto("/")
  await expect(page).toHaveTitle("plexq React UI Template")
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await expectNoA11yViolations(page, testInfo)

  await page.getByRole("textbox", { name: "Email" }).fill("admin@example.com")
  await page.getByLabel("Password").fill("Pa55word!")
  await page.getByRole("button", { name: "Sign in" }).click()

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByText("25 registered users")).toBeVisible()
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible()
  await expect(page.getByRole("banner")).toBeVisible()
  await expectNoA11yViolations(page, testInfo)
})
