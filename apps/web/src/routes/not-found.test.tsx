import axe from "axe-core"
import { loginAs } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("an unknown URL shows the localized 404 naming the path, with a way home", async () => {
  loginAs("member")
  const { screen, router } = await renderRoute("/nope")
  await expect.element(screen.getByRole("heading", { name: "Page not found" })).toBeVisible()
  await expect.element(screen.getByText("Nothing exists at /nope.")).toBeVisible()
  await screen.getByRole("link", { name: "Back to the dashboard" }).click()
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/")
})

test("a deep unknown path still 404s", async () => {
  const { screen } = await renderRoute("/a/b/c")
  await expect.element(screen.getByRole("heading", { name: "Page not found" })).toBeVisible()
  await expect.element(screen.getByText("Nothing exists at /a/b/c.")).toBeVisible()
})

test("the 404 page has no axe violations", async () => {
  const { screen } = await renderRoute("/nope")
  await expect.element(screen.getByRole("heading", { name: "Page not found" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})

test("the forbidden route renders the localized 403 with a way home", async () => {
  const { screen } = await renderRoute("/forbidden")
  await expect.element(screen.getByRole("heading", { name: "Access denied" })).toBeVisible()
  await expect.element(screen.getByRole("link", { name: "Back to the dashboard" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})

test("the public about page renders localized content from the lazy legal namespace", async () => {
  const { screen } = await renderRoute("/about")
  await expect.element(screen.getByRole("heading", { name: "About" })).toBeVisible()
  await expect.element(screen.getByText("reference implementation", { exact: false })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})

test("the public privacy page renders localized content from the lazy legal namespace", async () => {
  const { screen } = await renderRoute("/privacy")
  await expect.element(screen.getByRole("heading", { name: "Privacy policy" })).toBeVisible()
  await expect.element(screen.getByText("local storage", { exact: false })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
