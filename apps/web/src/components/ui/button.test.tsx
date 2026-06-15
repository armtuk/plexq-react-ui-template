import axe from "axe-core"
import { userEvent } from "vitest/browser"
import { Button } from "~/components/ui/button.tsx"
import { expect, test } from "~/test/fixtures.browser.ts"
import { renderWithProviders } from "~/test/render.tsx"

test("renders every variant as a button reachable by role and accessible name", async () => {
  const screen = await renderWithProviders(
    <main>
      <Button>Save</Button>
      <Button variant="outline">Cancel</Button>
      <Button variant="destructive">Delete</Button>
      <Button variant="ghost" size="icon" aria-label="Settings">
        ⚙
      </Button>
    </main>,
  )
  await expect.element(screen.getByRole("button", { name: "Save" })).toBeVisible()
  await expect.element(screen.getByRole("button", { name: "Cancel" })).toBeVisible()
  await expect.element(screen.getByRole("button", { name: "Delete" })).toBeVisible()
  await expect.element(screen.getByRole("button", { name: "Settings" })).toBeVisible()
})

test("activates from the keyboard: focus + Enter clicks it", async () => {
  const activations: Array<string> = []
  const screen = await renderWithProviders(
    <main>
      <Button onClick={() => activations.push("saved")}>Save</Button>
    </main>,
  )
  const button = screen.getByRole("button", { name: "Save" })
  await expect.element(button).toBeVisible()
  ;(button.element() as HTMLElement).focus()
  await userEvent.keyboard("{Enter}")
  expect(activations).toEqual(["saved"])
})

test("a disabled button is exposed as disabled and does not activate", async () => {
  const activations: Array<string> = []
  const screen = await renderWithProviders(
    <main>
      <Button disabled onClick={() => activations.push("saved")}>
        Save
      </Button>
    </main>,
  )
  const button = screen.getByRole("button", { name: "Save" })
  await expect.element(button).toBeDisabled()
  expect(activations).toEqual([])
})

test("rendered buttons have no axe violations", async () => {
  const screen = await renderWithProviders(
    <main>
      <Button>Save</Button>
      <Button variant="ghost" size="icon" aria-label="Settings">
        ⚙
      </Button>
    </main>,
  )
  const results = await axe.run(screen.container)
  expect(results.violations).toEqual([])
})
