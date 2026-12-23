import { readFileSync } from "node:fs"
import { expect, type Page } from "@playwright/test"
import {
  button,
  COURSE_FILE,
  expectOpen,
  heading,
  inList,
  moduleList,
  notes,
  openSettings,
  rows,
  serveCourse,
  test,
  title,
  warning,
} from "./helpers"

const one = { id: "one", title: "Lesson one", html: "<h2>Start here</h2><p>First text</p>" }
const two = { id: "two", title: "Lesson two", html: "<p>Second text</p>" }
const article = (page: Page) => page.getByRole("article")
const editor = (page: Page) => page.getByRole("textbox", { name: "Content" })
const editModule = async (page: Page, module: string) => {
  await openSettings(page)
  await button(page, `Edit ${module}`).click()
  await expect(heading(page)).toHaveText("Edit Module")
}
const renameTo = async (page: Page, from: string, to: string) => {
  await editModule(page, from)
  await title(page).fill(to)
  await button(page, "Save Module").click()
  await expect(heading(page)).toHaveText("Settings")
}

test.beforeEach(async ({ page }) => {
  await serveCourse(page, [one, two])
  await page.goto("./")
})

test("a first visit shows every Module with its Original title and Content", async ({ page }) => {
  await expect(moduleList(page)).toHaveText([/Lesson one/, /Lesson two/])
  await expect(article(page).getByRole("heading", { name: "Start here" })).toBeVisible()
  await button(page, "Next").click()
  await expectOpen(page, "Lesson two")
  await expect(article(page).getByText("Second text")).toBeVisible()
  await openSettings(page)
  await expect(page.getByText("No Backup yet")).toBeVisible()
  await expect(page.getByText("Export one to keep your work safe.")).toHaveCount(0)
})

test("a corrected Module arrives on the next visit and keeps Notes and Done, but an edited Module stays", async ({ page }) => {
  await notes(page, "Lesson one").fill("My notes")
  await button(page, "Mark as done").click()
  await renameTo(page, "Lesson two", "My lesson two")

  await serveCourse(page, [
    { ...one, title: "Lesson one, corrected", html: "<p>Corrected text</p>" },
    { id: "new", title: "Lesson one and a half", html: "" },
    { ...two, html: "<p>Corrected too</p>" },
  ])
  await page.reload()
  await expect(moduleList(page)).toHaveText([/Lesson one, corrected/, /Lesson one and a half/, /My lesson two/])
  await expect(page.getByText("1 of 3 done", { exact: true })).toBeVisible()
  await inList(page, "Lesson one, corrected").click()
  await expect(article(page).getByText("Corrected text")).toBeVisible()
  await expect(notes(page, "Lesson one, corrected")).toHaveValue("My notes")
  await inList(page, "My lesson two").click()
  await expect(article(page).getByText("Second text")).toBeVisible()
})

test("Restore original brings back the title and Content, only once saved, and keeps Notes and Done", async ({ page }) => {
  await notes(page, "Lesson one").fill("My notes")
  await button(page, "Mark as done").click()
  await editModule(page, "Lesson one")
  await expect(button(page, "Restore original")).toHaveCount(0)
  await title(page).fill("Mine")
  await editor(page).click()
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.type("My own text")
  await button(page, "Save Module").click()

  await editModule(page, "Mine")
  await button(page, "Restore original").click()
  await expect(title(page)).toHaveValue("Lesson one")
  await expect(editor(page)).toHaveText("Start hereFirst text")
  await button(page, "Cancel").click()
  await expect(warning(page)).toBeVisible()
  await button(page, "Leave without saving").click()
  await expect(rows(page).nth(1)).toContainText("Mine")

  await editModule(page, "Mine")
  await button(page, "Restore original").click()
  await button(page, "Save Module").click()
  await expect(rows(page).nth(1)).toContainText("Lesson one")
  await editModule(page, "Lesson one")
  await expect(button(page, "Restore original")).toHaveCount(0)
  await inList(page, "Lesson one").click()
  await expect(article(page).getByRole("heading", { name: "Start here" })).toBeVisible()
  await expect(notes(page, "Lesson one")).toHaveValue("My notes")
  await expect(button(page, "Mark as not done")).toBeVisible()
})

test("Restore original isn't offered for a Module that the learner adds", async ({ page }) => {
  await openSettings(page)
  await button(page, "Add Module").click()
  await title(page).fill("Extra")
  await expect(button(page, "Restore original")).toHaveCount(0)
  await button(page, "Save Module").click()
  await editModule(page, "Extra")
  await expect(button(page, "Restore original")).toHaveCount(0)
})

test("an exported course leaves out Notes and Done marks, and works as the course for everyone", async ({ page, browser }) => {
  await notes(page, "Lesson one").fill("Private")
  await button(page, "Mark as done").click()
  await renameTo(page, "Lesson two", "Lesson 2")
  await expect(page.getByText("Notes and Done marks are left out")).toBeVisible()

  const downloading = page.waitForEvent("download")
  await button(page, "Export course").click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe("course.json")
  const text = readFileSync(await download.path(), "utf8")
  expect(JSON.parse(text)).toEqual({ version: 1, modules: [one, { ...two, title: "Lesson 2" }] })

  // Someone else's browser.
  const context = await browser.newContext()
  await serveCourse(context, JSON.parse(text).modules)
  const other = await context.newPage()
  await other.goto(page.url())
  await expect(moduleList(other)).toHaveText([/Lesson one/, /Lesson 2/])
  await expect(other.getByText("0 of 2 done", { exact: true })).toBeVisible()
  await context.close()
})

test("an Original can't run code", async ({ page }) => {
  const html = '<p>Safe<img src="x" onerror="window.hacked = true"></p><p><a href="javascript:window.hacked = true">Link</a></p>'
  await serveCourse(page, [{ ...one, html }])
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(article(page).getByText("Safe")).toBeVisible()
  await expect(article(page).locator("img, a")).toHaveCount(0)

  const downloading = page.waitForEvent("download")
  await openSettings(page)
  await button(page, "Export course").click()
  expect(JSON.parse(readFileSync(await (await downloading).path(), "utf8")).modules[0].html).toBe("<p>Safe</p><p>Link</p>")
})

test("a course that can't be loaded says so instead of showing an empty page, and keeps the learner's data", async ({ page }) => {
  await button(page, "Mark as done").click()
  await page.route(COURSE_FILE, (route) => route.abort())
  await page.reload()
  await expect(page.getByRole("alert")).toContainText("The course couldn't be loaded")

  await serveCourse(page, [one, two])
  await button(page, "Reload").click()
  await expect(page.getByText("1 of 2 done", { exact: true })).toBeVisible()
})

test("a Backup from before the course had Originals gets their Content where the learner had none", async ({ page }) => {
  const saved = { notes: "", done: false }
  const modules = [
    { ...saved, id: "start-1", title: "Pick your path", html: "", notes: "My notes" },
    { ...saved, id: "start-2", title: "Grill with docs", html: "<p>Pasted</p>" },
  ]
  await serveCourse(page, [
    { id: "start-1", title: "Pick your path", html: "<p>Shared one</p>" },
    { id: "start-2", title: "Grill with docs", html: "<p>Shared two</p>" },
  ])
  await page.reload()
  await openSettings(page)
  await button(page, "Import Backup").click()
  const choosing = page.waitForEvent("filechooser")
  await button(page, "Choose Backup file").click()
  const text = JSON.stringify({ version: 1, modules, lastBackupAt: "2026-12-01T12:00:00.000Z" })
  await (await choosing).setFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) })
  await expect(page.getByText("Backup imported")).toBeVisible()

  await inList(page, "Pick your path").click()
  await expect(article(page).getByText("Shared one")).toBeVisible()
  await expect(notes(page, "Pick your path")).toHaveValue("My notes")
  await inList(page, "Grill with docs").click()
  await expect(article(page).getByText("Pasted")).toBeVisible()
})

test("typing and undoing it leaves a Module the same as its Original, even one with blank lines at its end", async ({ page }) => {
  await serveCourse(page, [{ ...one, html: "<p>First text</p><p></p><p></p>" }])
  await page.reload()
  await editModule(page, "Lesson one")
  await editor(page).getByText("First text").click()
  await page.keyboard.press("End")
  await page.keyboard.type("x")
  await expect(editor(page)).toContainText("First textx")
  await page.keyboard.press("Backspace")
  await expect(editor(page)).not.toContainText("First textx")
  await button(page, "Cancel").click()
  await expect(heading(page)).toHaveText("Settings")
  await expect(warning(page)).toHaveCount(0)
})
