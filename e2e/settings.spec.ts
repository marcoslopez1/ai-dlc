import { expect, test, type Page } from "@playwright/test"
import { button, expectOpen, inList, moduleList, TITLES } from "./helpers"

const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const title = (page: Page) => page.getByLabel("Title")
const rows = (page: Page) => page.getByRole("table", { name: "Modules" }).getByRole("row")
const openSettings = async (page: Page) => {
  await button(page, "Settings").click()
  await expect(heading(page)).toHaveText("Settings")
}

test.beforeEach(({ page }) => page.goto("./"))

test("Settings lists every Module with its order, title, Content and Done state", async ({ page }) => {
  await inList(page, "Grill with docs").click()
  await button(page, "Mark as done").click()
  await openSettings(page)

  await expect(button(page, "Settings")).toHaveAttribute("aria-current", "page")
  await expect(moduleList(page).and(page.locator("[aria-current]"))).toHaveCount(0)
  await expect(rows(page)).toHaveText([
    /Order.*Module.*Content.*Done/,
    ...TITLES.map((t, i) => new RegExp(`^${i + 1}${t}Empty\\s*${t === "Grill with docs" ? "Done" : "Not done"}`)),
  ])
})

test("a Module can be added at the end of Course order, not Done", async ({ page }) => {
  await openSettings(page)
  await button(page, "Add Module").click()
  await expect(heading(page)).toHaveText("Add Module")
  await expect(button(page, "Settings")).toHaveAttribute("aria-current", "page")
  await title(page).fill("Extra practice")
  await button(page, "Save Module").click()

  await expect(page.getByText("Module saved")).toBeVisible()
  await expect(heading(page)).toHaveText("Settings")
  await expect(rows(page).last()).toHaveText(/^8Extra practiceEmptyNot done/)

  await page.reload()
  await expect(page.getByText("0 of 8 done", { exact: true })).toBeVisible()
  await expect(moduleList(page).last()).toHaveText(/Extra practice/)
})

test("renaming a Module changes its title everywhere and keeps its Done mark", async ({ page }) => {
  await button(page, "Mark as done").click()
  await openSettings(page)
  await button(page, "Edit Pick your path").click()
  await expect(heading(page)).toHaveText("Edit Module")
  await expect(title(page)).toHaveValue("Pick your path")
  await title(page).fill("Choose a path")
  await button(page, "Save Module").click()

  await expect(rows(page).nth(1)).toHaveText(/^1Choose a pathEmpty\s*Done/)
  await page.reload()
  await inList(page, "Choose a path").click()
  await expectOpen(page, "Choose a path")
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
  await expect(page.getByText("Pick your path")).toHaveCount(0)
})

test("saving is blocked while the title is empty or only spaces", async ({ page }) => {
  await openSettings(page)
  await button(page, "Add Module").click()
  await expect(button(page, "Save Module")).toBeDisabled()
  await title(page).fill("   ")
  await expect(button(page, "Save Module")).toBeDisabled()
  await title(page).press("Enter")
  await expect(heading(page)).toHaveText("Add Module")
  await title(page).fill("Extra")
  await expect(button(page, "Save Module")).toBeEnabled()
})

const warning = (page: Page) => page.getByRole("alertdialog", { name: "Leave without saving?" })
const editFirst = async (page: Page) => {
  await openSettings(page)
  await button(page, "Edit Pick your path").click()
}

const waysOut: [string, (page: Page) => Promise<void>, string][] = [
  ["Cancel", (page) => button(page, "Cancel").click(), "Settings"],
  ["Settings in the sidebar", (page) => button(page, "Settings").click(), "Settings"],
  ["a Module in the sidebar", (page) => inList(page, "Sandcastle").click(), "Sandcastle"],
]
for (const [name, leave, destination] of waysOut) {
  test(`leaving through ${name} asks first when there are unsaved changes`, async ({ page }) => {
    await editFirst(page)
    await title(page).fill("Something else")

    await leave(page)
    await expect(button(page, "Keep editing")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(warning(page)).toBeHidden()
    await expect(title(page)).toHaveValue("Something else")

    await leave(page)
    await button(page, "Leave without saving").click()
    await expect(heading(page)).toHaveText(destination)
    await expect(inList(page, "Pick your path")).toBeVisible()
    await expect(page.getByText("Something else")).toHaveCount(0)
  })

  test(`leaving through ${name} doesn't ask when nothing changed`, async ({ page }) => {
    await editFirst(page)
    await title(page).fill("Something else")
    await title(page).fill("Pick your path")
    await leave(page)
    await expect(heading(page)).toHaveText(destination)
    await expect(warning(page)).toHaveCount(0)
  })
}

test("cancelling a new Module with a title asks first, and doesn't add it", async ({ page }) => {
  await openSettings(page)
  await button(page, "Add Module").click()
  await title(page).fill("Extra")
  await button(page, "Cancel").click()
  await button(page, "Leave without saving").click()
  await expect(rows(page)).toHaveCount(8)
})

const expectClosesWithoutWarning = async (page: Page) => {
  const warnings: string[] = []
  // Without a listener, Playwright accepts the warning silently.
  page.on("dialog", (dialog) => {
    warnings.push(dialog.type())
    void dialog.accept()
  })
  const closed = page.waitForEvent("close")
  await page.close({ runBeforeUnload: true })
  await closed
  expect(warnings).toEqual([])
}

test("closing the tab while editing doesn't warn when nothing changed", async ({ page }) => {
  await editFirst(page)
  await title(page).fill("Something else")
  await title(page).fill("Pick your path")
  await expectClosesWithoutWarning(page)
})

test("closing the tab triggers the browser's own warning only with unsaved changes", async ({ page }) => {
  await editFirst(page)
  await title(page).fill("Something else")
  const asked = page.waitForEvent("dialog")
  await page.close({ runBeforeUnload: true })
  const dialog = await asked
  expect(dialog.type()).toBe("beforeunload")
  await dialog.dismiss()

  await button(page, "Save Module").click()
  await expect(heading(page)).toHaveText("Settings")
  await expectClosesWithoutWarning(page)
})

test("a failed save keeps the edit page open with its unsaved changes, and can be tried again", async ({ page }) => {
  await openSettings(page)
  await button(page, "Add Module").click()
  await title(page).fill("Extra")
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      Storage.prototype.setItem = setItem
      throw new DOMException("Full", "QuotaExceededError")
    }
  })

  await button(page, "Save Module").click()
  await expect(page.getByText("This browser couldn't save the Module")).toBeVisible()
  await expect(title(page)).toHaveValue("Extra")
  await expect(moduleList(page)).toHaveCount(7)
  await button(page, "Cancel").click()
  await button(page, "Keep editing").click()

  await button(page, "Save Module").click()
  await expect(rows(page).last()).toHaveText(/^8Extra/)
  await page.reload()
  await expect(moduleList(page)).toHaveCount(8)
})
