import { expectNoA11yViolations } from "./axe.ts"
import { expect, test } from "./fixtures.ts"

test("boots the shell with dashboard, nav landmarks, and a clean full-page axe audit", async ({ page }, testInfo) => {
  await page.goto("/")
  await expect(page).toHaveTitle("plexq React UI Template")
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible()
  await expect(page.getByRole("banner")).toBeVisible()
  await expectNoA11yViolations(page, testInfo)
})
