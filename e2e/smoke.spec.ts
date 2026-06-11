import { expectNoA11yViolations } from "./axe.ts"
import { expect, test } from "./fixtures.ts"

test("boots the app, shows the app heading by role, and passes a full-page axe audit", async ({ page }, testInfo) => {
  await page.goto("/")
  await expect(page).toHaveTitle("plexq React UI Template")
  await expect(page.getByRole("heading", { name: "plexq-template" })).toBeVisible()
  await expectNoA11yViolations(page, testInfo)
})
