import { expect, test, type Page } from "@playwright/test"
import { allowSaving, blockSaving, button, cannotSave, expectOpen, moduleList } from "./helpers"

const KEY = "course-tracker"
const openWithStored = async (page: Page, stored: string) => {
  await page.goto("./")
  await page.evaluate(([key, stored]) => localStorage.setItem(key!, stored!), [KEY, stored])
  await page.reload()
}

test("a failed save of a Done mark says so until saving works again", async ({ page }) => {
  await page.goto("./")
  await blockSaving(page)
  await button(page, "Mark as done").click()
  await expect(cannotSave(page)).toBeVisible()
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()

  await button(page, "Next").click()
  await expect(cannotSave(page)).toBeVisible()

  await allowSaving(page)
  await button(page, "Mark as done").click()
  await expect(cannotSave(page)).toHaveCount(0)
  await page.reload()
  await expect(page.getByText("2 of 7 done", { exact: true })).toBeVisible()
})

for (const [name, stored] of [
  ["damaged", '{"version":1,"modules":[{"id":"a","title":"My Module'],
  ["of an unknown shape", "{}"],
] as const) {
  test(`stored data that is ${name} is reported and kept, not silently replaced`, async ({ page }) => {
    await openWithStored(page, stored)
    const unreadable = page.getByRole("alert").filter({ hasText: "Your saved data couldn't be read" })
    await expect(unreadable).toBeVisible()
    await expect(moduleList(page)).toHaveCount(7)

    await button(page, "Mark as done").click()
    await page.reload()
    await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
    await expect(unreadable).toHaveCount(0)
    expect(await page.evaluate(() => Object.values(localStorage))).toContain(stored)
  })
}

test("a course without Modules says so, shows no Progress and offers to add one", async ({ page }) => {
  await openWithStored(page, '{"version":1,"modules":[],"lastBackupAt":null}')
  await expect(page.getByRole("heading", { name: "No Modules yet" })).toBeVisible()
  await expect(page.getByText("0 of 0 done")).toBeVisible()
  const filled = await page.getByRole("progressbar", { name: "Progress" }).evaluate((bar) => {
    return bar.firstElementChild!.getBoundingClientRect().right - bar.getBoundingClientRect().left
  })
  expect(filled).toBeCloseTo(0)

  await button(page, "Add Module").click()
  await page.getByLabel("Title").fill("First")
  await button(page, "Save Module").click()
  await moduleList(page).click()
  await expectOpen(page, "First")
})
