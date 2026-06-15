import { usePrefsStore } from "~/stores/prefs.ts"
import { loginAs } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("the menu marks the current language as checked", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await screen.getByRole("button", { name: "Change language" }).click()
  await expect.element(screen.getByRole("menuitemradio", { name: "English" })).toHaveAttribute("aria-checked", "true")
  await expect.element(screen.getByRole("menuitemradio", { name: "Français" })).toHaveAttribute("aria-checked", "false")
})

test("switching to French updates all chrome live, syncs <html lang>, persists, and switches back", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()

  await screen.getByRole("button", { name: "Change language" }).click()
  await screen.getByRole("menuitemradio", { name: "Français" }).click()
  await expect.element(screen.getByRole("menu")).not.toBeInTheDocument()

  await expect.element(screen.getByRole("heading", { name: "Tableau de bord" })).toBeVisible()
  await expect.element(screen.getByRole("navigation", { name: "Navigation principale" })).toBeVisible()
  expect(document.documentElement.lang).toBe("fr")
  expect(usePrefsStore.getState().language).toBe("fr")

  await screen.getByRole("button", { name: "Changer de langue" }).click()
  await screen.getByRole("menuitemradio", { name: "English" }).click()
  await expect.element(screen.getByRole("menu")).not.toBeInTheDocument()

  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  expect(document.documentElement.lang).toBe("en")
  expect(usePrefsStore.getState().language).toBe("en")
})
