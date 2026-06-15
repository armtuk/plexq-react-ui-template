import axe from "axe-core"
import { userEvent } from "vitest/browser"
import { loginAs } from "~/test/auth.ts"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderRoute } from "~/test/render.tsx"

test("the shell exposes banner, navigation, and main landmarks", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("banner")).toBeVisible()
  await expect.element(screen.getByRole("navigation", { name: "Main navigation" })).toBeVisible()
  await expect.element(screen.getByRole("main")).toBeVisible()
})

test("the skip link is the first focusable element, appears on focus, and targets the main content", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  await expect.element(screen.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  const skipLink = screen.getByRole("link", { name: "Skip to content" })
  expect(screen.container.querySelector("a")).toBe(skipLink.element())
  ;(skipLink.element() as HTMLElement).focus()
  await expect.element(skipLink).toHaveFocus()
  await expect.element(skipLink).toBeVisible()
  expect(skipLink.element().getAttribute("href")).toBe("#main-content")
  expect(screen.getByRole("main").element().id).toBe("main-content")
})

test("expands and collapses the Company section with the keyboard", async () => {
  loginAs("admin")
  const { screen } = await renderRoute("/")
  const trigger = screen.getByRole("button", { name: "Company" })
  await expect.element(trigger).toBeVisible()
  await expect.element(screen.getByRole("link", { name: "About" })).not.toBeInTheDocument()
  ;(trigger.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  await expect.element(screen.getByRole("link", { name: "About" })).toBeVisible()
  await expect.element(screen.getByRole("link", { name: "Privacy" })).toBeVisible()
  await userEvent.keyboard("{Enter}")
  await expect.element(screen.getByRole("link", { name: "About" })).not.toBeInTheDocument()
})

test("marks the active sub-item with aria-current and highlights its section", async () => {
  const { screen } = await renderRoute("/about")
  const aboutLink = screen.getByRole("link", { name: "About" })
  await expect.element(aboutLink).toBeVisible()
  await expect.element(aboutLink).toHaveAttribute("aria-current", "page")
  const sectionTrigger = screen.getByRole("button", { name: "Company" })
  expect(sectionTrigger.element().hasAttribute("data-active")).toBe(true)
  const dashboardLink = screen.getByRole("link", { name: "Dashboard" })
  expect(dashboardLink.element().getAttribute("aria-current")).not.toBe("page")
})

test("the shell with the section expanded has no axe violations", async () => {
  const { screen } = await renderRoute("/about")
  await expect.element(screen.getByRole("link", { name: "About" })).toBeVisible()
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
