import { expect, type Page } from "@playwright/test"
import { button, expectOpen, heading, inList, moduleList, notes, openSettings, rows, serveCourse, test, title } from "./helpers"

const one = { id: "one", title: "Lesson one", html: "<p>First text</p>" }
const two = { id: "two", title: "Lesson two", html: "" }
const three = { id: "three", title: "Lesson three", html: "" }
const confirmation = (page: Page, module: string) => page.getByRole("alertdialog", { name: `Delete ${module}?` })
const expectOrder = async (page: Page, ...titles: string[]) => {
  await expect(moduleList(page)).toHaveText(titles.map((title, i) => new RegExp(`^${i + 1}${title}$`)))
  await expect(rows(page)).toHaveText([/Order/, ...titles.map((title, i) => new RegExp(`^${i + 1}${title}(Added|Empty)`))])
}

test.beforeEach(async ({ page }) => {
  await serveCourse(page, [one, two, three])
  await page.goto("./")
})

test("moving a Module changes the Course order everywhere, and stops at the ends", async ({ page }) => {
  await openSettings(page)
  await expect(button(page, "Move Lesson one up")).toBeDisabled()
  await expect(button(page, "Move Lesson three down")).toBeDisabled()

  await button(page, "Move Lesson three up").click()
  await expectOrder(page, "Lesson one", "Lesson three", "Lesson two")
  await button(page, "Move Lesson one down").click()
  await expectOrder(page, "Lesson three", "Lesson one", "Lesson two")
  await expect(button(page, "Move Lesson three up")).toBeDisabled()
  await expect(button(page, "Move Lesson one up")).toBeEnabled()

  await page.reload()
  await expectOpen(page, "Lesson three")
  await button(page, "Next").click()
  await expectOpen(page, "Lesson one")
  await button(page, "Next").click()
  await expectOpen(page, "Lesson two")
  await expect(button(page, "Next")).toBeDisabled()
})

test("a Module can be moved all the way by keyboard without losing the place", async ({ page }) => {
  await openSettings(page)
  await button(page, "Move Lesson three up").focus()
  await page.keyboard.press("Enter")
  await expect(button(page, "Move Lesson three up")).toBeFocused()
  await page.keyboard.press("Enter")
  await expectOrder(page, "Lesson three", "Lesson one", "Lesson two")
  // The button that was pressed is disabled now.
  await expect(button(page, "Move Lesson three down")).toBeFocused()
})

test("a Duplicate comes right after the first one, with its Content but not its Notes or Done mark", async ({ page }) => {
  await notes(page, "Lesson one").fill("My notes")
  await button(page, "Mark as done").click()
  await openSettings(page)
  await button(page, "Duplicate Lesson one").click()
  await expect(page.getByText("Duplicated Lesson one")).toBeVisible()
  await expect(rows(page)).toHaveText([
    /Order/,
    /^1Lesson oneAdded\s*Done/,
    /^2Lesson one \(copy\)AddedNot done/,
    /^3Lesson two/,
    /^4Lesson three/,
  ])

  await page.reload()
  await inList(page, "Lesson one (copy)").click()
  await expect(page.getByRole("article").getByText("First text")).toBeVisible()
  await expect(notes(page, "Lesson one (copy)")).toHaveValue("")
  await inList(page, /^.*Lesson one$/).click()
  await expect(notes(page, "Lesson one")).toHaveValue("My notes")
})

test("deleting asks first, and mentions Notes and course updates only when they apply", async ({ page }) => {
  await notes(page, "Lesson one").fill("My notes")
  await openSettings(page)
  await button(page, "Duplicate Lesson one").click()

  await button(page, "Delete Lesson one").click()
  await expect(confirmation(page, "Lesson one")).toContainText("Notes")
  await expect(confirmation(page, "Lesson one")).toContainText("won't come back with course updates")
  await expect(button(page, "Cancel")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(confirmation(page, "Lesson one")).toHaveCount(0)
  await expect(button(page, "Delete Lesson one")).toBeFocused()

  await button(page, "Delete Lesson one (copy)").click()
  await expect(confirmation(page, "Lesson one (copy)")).toContainText("can't be undone")
  await expect(confirmation(page, "Lesson one (copy)")).not.toContainText("Notes")
  await expect(confirmation(page, "Lesson one (copy)")).not.toContainText("course updates")
  await button(page, "Cancel").click()
  await expect(rows(page)).toHaveCount(5)

  await button(page, "Delete Lesson two").click()
  // The second click of a double-click does nothing.
  await button(page, "Delete Module").dblclick()
  await expect(page.getByText("Deleted Lesson two")).toHaveCount(1)
  await expectOrder(page, "Lesson one", "Lesson one \\(copy\\)", "Lesson three")
  await expect(button(page, "Delete Lesson three")).toBeFocused()

  await page.reload()
  await expect(moduleList(page)).toHaveCount(3)
  await expect(inList(page, "Lesson two")).toHaveCount(0)
})

test("deleting the open Module opens the first one that isn't Done", async ({ page }) => {
  await button(page, "Mark as done").click()
  await inList(page, "Lesson three").click()
  await openSettings(page)
  await button(page, "Delete Lesson three").click()
  await button(page, "Delete Module").click()
  await page.reload()
  await expectOpen(page, "Lesson two")
})

test("after every Module is deleted there is a way to add one, and none come back", async ({ page }) => {
  await openSettings(page)
  for (const module of ["Lesson one", "Lesson two", "Lesson three"]) {
    await button(page, `Delete ${module}`).click()
    await button(page, "Delete Module").click()
    await expect(inList(page, module)).toHaveCount(0)
  }
  await expect(page.getByRole("heading", { name: "No Modules yet" })).toBeVisible()
  await expect(button(page, "Add Module")).toBeFocused()

  await page.reload()
  await expect(heading(page)).toHaveText("No Modules yet")
  await expect(moduleList(page)).toHaveCount(0)
  await openSettings(page)
  await expect(page.getByRole("heading", { name: "No Modules yet" })).toBeVisible()
  await button(page, "Add Module").click()
  await title(page).fill("My own")
  await button(page, "Save Module").click()
  await expect(rows(page)).toHaveCount(2)
})
