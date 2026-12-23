import { expect } from "@playwright/test"
import { allowSaving, blockSaving, button, cannotSave, expectOpen, inList, notes, openSettings, test } from "./helpers"

test.beforeEach(({ page }) => page.goto("./"))

test("each Module has its own Notes, saved as they are typed", async ({ page }) => {
  await expect(notes(page, "Pick your path")).toHaveValue("")
  await notes(page, "Pick your path").pressSequentially("Tried the CLI\nIt worked")
  // Straight away, with no time to save later.
  await page.reload()
  await expect(notes(page, "Pick your path")).toHaveValue("Tried the CLI\nIt worked")

  await inList(page, "Sandcastle").click()
  await expect(notes(page, "Sandcastle")).toHaveValue("")
  await notes(page, "Sandcastle").fill("Second Notes")
  await inList(page, "Pick your path").click()
  await expect(notes(page, "Pick your path")).toHaveValue("Tried the CLI\nIt worked")

  await page.reload()
  await inList(page, "Sandcastle").click()
  await expectOpen(page, "Sandcastle")
  await expect(notes(page, "Sandcastle")).toHaveValue("Second Notes")
})

test("the Notes panel fills the right side, next to the Content", async ({ page }) => {
  const panel = (await page.getByRole("region", { name: "Notes" }).boundingBox())!
  const content = (await page.getByRole("article").boundingBox())!
  expect(panel).toMatchObject({ width: 368, y: content.y, height: content.height })
  expect(panel.x).toBe(content.x + content.width)
  expect(panel.x + panel.width).toBe(page.viewportSize()!.width)
})

test("changing the Done mark leaves the Notes alone", async ({ page }) => {
  await notes(page, "Pick your path").fill("Keep me")
  await button(page, "Mark as done").click()
  await expect(notes(page, "Pick your path")).toHaveValue("Keep me")
  await button(page, "Mark as not done").click()
  await page.reload()
  await expect(notes(page, "Pick your path")).toHaveValue("Keep me")
})

test("Notes that can't be saved stay on screen, with a message until saving works again", async ({ page }) => {
  await notes(page, "Pick your path").fill("Saved")
  await blockSaving(page)
  await notes(page, "Pick your path").press("End")
  await page.keyboard.type(" and not saved")
  await expect(cannotSave(page)).toBeVisible()
  await openSettings(page)
  await expect(cannotSave(page)).toBeVisible()
  await inList(page, "Pick your path").click()
  await expect(notes(page, "Pick your path")).toHaveValue("Saved and not saved")

  await allowSaving(page)
  await notes(page, "Pick your path").press("End")
  await page.keyboard.type("!")
  await expect(cannotSave(page)).toHaveCount(0)
  await page.reload()
  await expect(notes(page, "Pick your path")).toHaveValue("Saved and not saved!")
})

test("long Notes scroll inside their panel", async ({ page }) => {
  await notes(page, "Pick your path").fill("A line\n".repeat(200))
  await expect(button(page, "Mark as done")).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 })
  expect(await notes(page, "Pick your path").evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
})

test("one undo in Notes takes back more than a letter", async ({ page }) => {
  await notes(page, "Pick your path").pressSequentially("Something")
  await page.keyboard.press("ControlOrMeta+Z")
  expect((await notes(page, "Pick your path").inputValue()).length).toBeLessThan("Something".length - 1)
  await page.keyboard.press("ControlOrMeta+Shift+Z")
  await expect(notes(page, "Pick your path")).toHaveValue("Something")
  await page.reload()
  await expect(notes(page, "Pick your path")).toHaveValue("Something")
})
