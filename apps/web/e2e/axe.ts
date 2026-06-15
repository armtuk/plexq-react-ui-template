import AxeBuilder from "@axe-core/playwright"
import { expect, type Page, type TestInfo } from "@playwright/test"

/**
 * Reusable full-page a11y audit: WCAG 2.0/2.1 A+AA, scoped to #root so
 * third-party iframes never pollute results. Violations are attached to the
 * test report as JSON, then the assertion fails the test if any exist.
 */
export const expectNoA11yViolations = async (page: Page, testInfo: TestInfo): Promise<void> => {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).include("#root").analyze()
  await testInfo.attach("axe-violations.json", { body: JSON.stringify(results.violations, null, 2), contentType: "application/json" })
  expect(results.violations).toEqual([])
}
