import axe from "axe-core"
import { useAuthStore } from "~/features/auth/store.ts"
import { loginAs, logoutTestSession } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("an unauthenticated visit to a protected route lands on login carrying the return path", async () => {
  logoutTestSession()
  const { screen, router } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/login")
  expect(router.state.location.search).toMatchObject({ redirect: "/" })
})

test("a deep link to the admin page is captured in the redirect search param", async () => {
  logoutTestSession()
  const { screen, router } = await renderRoute("/admin")
  await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible()
  expect(router.state.location.search).toMatchObject({ redirect: "/admin" })
})

test("a member reaches the dashboard but the admin route bounces to the 403 page", async () => {
  loginAs("member")
  const dashboard = await renderRoute("/")
  await expect.element(dashboard.screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()

  const admin = await renderRoute("/admin")
  await expect.element(admin.screen.getByRole("heading", { name: "Access denied" })).toBeVisible()
  expect(admin.router.state.location.pathname).toBe("/forbidden")
})

test("an admin reaches the admin page through both gates", async () => {
  loginAs("admin")
  const { screen, router } = await renderRoute("/admin")
  await expect.element(screen.getByRole("heading", { name: "Admin" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/admin")
})

test("nav hides the Admin entry from members and shows it to admins (defense in depth)", async () => {
  loginAs("member")
  const memberView = await renderRoute("/")
  await expect.element(memberView.screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect.element(memberView.screen.getByRole("link", { name: "Admin" })).not.toBeInTheDocument()

  loginAs("admin")
  const adminView = await renderRoute("/")
  await expect.element(adminView.screen.getByRole("link", { name: "Admin" })).toBeVisible()
})

test("logout from the header account menu returns to login and clears the session", async () => {
  loginAs("admin")
  const { screen, router } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await screen.getByRole("button", { name: "Account menu for Ada Lovelace" }).click()
  await screen.getByRole("menuitem", { name: "Sign out" }).click()
  await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/login")
  expect(useAuthStore.getState().session).toBeNull()
})

test("a visit to /login while already authenticated bounces home (no redirect loops)", async () => {
  loginAs("admin")
  const { screen, router } = await renderRoute("/login")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  expect(router.state.location.pathname).toBe("/")
})

test("the login page has no axe violations", async () => {
  logoutTestSession()
  const { screen } = await renderRoute("/login")
  await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
