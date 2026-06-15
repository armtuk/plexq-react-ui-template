import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router"
import axe from "axe-core"
import type { ReactElement } from "react"
import { I18nextProvider } from "react-i18next"
import { vi } from "vitest"
import { render } from "vitest-browser-react"
import { ErrorPage } from "~/components/errors/error-page.tsx"
import { expect, test } from "~/test/fixtures.browser.ts"
import { testI18n } from "~/test/i18n.ts"

/** A real route whose loader throws `failTimes` times — the error surface is exercised through the router, not in isolation. */
const renderThrowingRoute = async (failTimes: number) => {
  let attempts = 0
  const rootRoute = createRootRoute()
  const throwingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    loader: (): void => {
      attempts += 1
      if (attempts <= failTimes) throw new Error("loader exploded")
    },
    errorComponent: ErrorPage,
    component: (): ReactElement => <p>Recovered content</p>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([throwingRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  const screen = await render(
    <I18nextProvider i18n={testI18n}>
      <RouterProvider router={router} />
    </I18nextProvider>,
  )
  return { screen, router }
}

test("a thrown loader error renders the localized error surface, not a blank page", async () => {
  const { screen } = await renderThrowingRoute(Number.POSITIVE_INFINITY)
  await expect.element(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible()
  await expect.element(screen.getByRole("button", { name: "Retry" })).toBeVisible()
  await expect.element(screen.getByRole("button", { name: "Reload the page" })).toBeVisible()
})

test("retry invalidates the router and recovers once the loader succeeds", async () => {
  const { screen, router } = await renderThrowingRoute(1)
  const invalidate = vi.spyOn(router, "invalidate")
  await expect.element(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible()
  await screen.getByRole("button", { name: "Retry" }).click()
  await expect.element(screen.getByText("Recovered content")).toBeVisible()
  expect(invalidate).toHaveBeenCalledTimes(1)
})

test("the technical detail is collapsed by default and reveals the stack on demand", async () => {
  const { screen } = await renderThrowingRoute(Number.POSITIVE_INFINITY)
  const summary = screen.getByText("Technical detail")
  await expect.element(summary).toBeVisible()
  await expect.element(screen.getByText("loader exploded", { exact: false })).not.toBeVisible()
  await summary.click()
  await expect.element(screen.getByText("loader exploded", { exact: false })).toBeVisible()
})

test("the error surface has no axe violations", async () => {
  const { screen } = await renderThrowingRoute(Number.POSITIVE_INFINITY)
  await expect.element(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
