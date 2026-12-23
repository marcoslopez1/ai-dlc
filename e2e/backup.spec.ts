import { readFileSync } from "node:fs"
import { expect, type Page } from "@playwright/test"
import {
  allowSaving,
  blockSaving,
  button,
  cannotSave,
  expectOpen,
  inList,
  moduleList,
  notes,
  openSettings,
  openWithStored,
  rows,
  test,
  title,
  TITLES,
  unreadable,
} from "./helpers"

const NOW = new Date("2026-12-23T12:00:00")
const importWarning = (page: Page) => page.getByRole("alertdialog", { name: "Replace everything with a Backup?" })
const problem = (page: Page) => page.getByRole("region", { name: "Backup" }).getByRole("alert")
const reminder = (page: Page) => page.getByRole("region", { name: "Backup" }).getByText(/^(Export one|Your last Backup is over)/)

const exportBackup = async (page: Page) => {
  const downloading = page.waitForEvent("download")
  await button(page, "Export Backup").click()
  const download = await downloading
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), "utf8") }
}
const chooseFile = async (page: Page) => {
  await button(page, "Import Backup").click()
  const choosing = page.waitForEvent("filechooser")
  await button(page, "Choose Backup file").click()
  return choosing
}
const importBackup = async (page: Page, text: string) => {
  const chooser = await chooseFile(page)
  await chooser.setFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) })
}
const module = (changes: object) => ({ id: "a", title: "From a file", html: "", notes: "", done: false, ...changes })
const backup = (...modules: object[]) =>
  JSON.stringify({ version: 1, modules, lastBackupAt: "2026-12-01T12:00:00.000Z" })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await page.goto("./")
})

test("a Backup restores everything after the browser is cleared", async ({ page }) => {
  const html =
    '<h2>Install</h2><p>Use <strong>two  spaces</strong> and <a target="_blank" rel="noopener noreferrer" href="https://example.com/">this</a></p><ul><li><p>One</p></li></ul><pre><code>a\n  b\n</code></pre><p></p><p>End</p>'
  const written = module({ id: "b", title: "Written", html, notes: "Mine\n too", done: true })
  await openWithStored(page, JSON.stringify({ version: 1, modules: [module({}), written], lastBackupAt: null }))
  await openSettings(page)
  await expect(page.getByText("Everything is stored in this browser only.")).toBeVisible()
  await expect(page.getByText("No Backup yet")).toBeVisible()

  const exported = await exportBackup(page)
  expect(exported.name).toBe("course-tracker-backup-2026-12-23.json")
  expect(JSON.parse(exported.text).modules).toEqual([module({}), written])
  await expect(page.getByText("Backup exported")).toBeVisible()
  await expect(page.getByText("Last Backup: 23 December 2026")).toBeVisible()

  await page.evaluate(() => localStorage.clear())
  await page.clock.setFixedTime(new Date("2026-12-25T12:00:00"))
  await page.reload()
  await expect(moduleList(page)).toHaveCount(7)
  await openSettings(page)
  await importBackup(page, exported.text)
  await expect(page.getByText("Backup imported")).toBeVisible()
  await expect(page.getByText("Last Backup: 23 December 2026")).toBeVisible()

  await page.reload()
  await expect(moduleList(page)).toHaveText([/From a file/, /Written/])
  await expect(page.getByText("1 of 2 done", { exact: true })).toBeVisible()
  await inList(page, "Written").click()
  await expectOpen(page, "Written")
  await expect(notes(page, "Written")).toHaveValue("Mine\n too")
  await expect(page.getByRole("article").getByRole("heading", { name: "Install" })).toBeVisible()

  await openSettings(page)
  await expect(page.getByText("Last Backup: 23 December 2026")).toBeVisible()
  // Nothing was lost or changed on the way.
  expect(JSON.parse((await exportBackup(page)).text).modules).toEqual([module({}), written])
})

test("cancelling an import at the warning or at the file choice changes nothing", async ({ page }) => {
  await button(page, "Mark as done").click()
  await openSettings(page)

  await button(page, "Import Backup").click()
  await expect(importWarning(page)).toContainText("Importing replaces every Module here")
  await expect(button(page, "Cancel")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(importWarning(page)).toBeHidden()

  await (await chooseFile(page)).setFiles([])
  await expect(importWarning(page)).toBeHidden()
  await expect(problem(page)).toHaveCount(0)
  await expect(rows(page)).toHaveCount(TITLES.length + 1)
  await page.reload()
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
})

test("a bad file is rejected with a reason and leaves everything as it was", async ({ page }) => {
  await button(page, "Mark as done").click()
  await openSettings(page)
  const good = backup(module({}))

  for (const text of ["Dear learner", good.slice(0, -20), '{"name":"something else"}', backup(module({ notes: undefined }))]) {
    await importBackup(page, text)
    await expect(problem(page)).toContainText("isn't a complete Course Tracker Backup")
    await expect(problem(page)).toContainText("Nothing was changed")
    // The message goes away while another file is being chosen.
    await button(page, "Import Backup").click()
    await expect(page.getByText("Nothing was changed")).toHaveCount(0)
    await button(page, "Cancel").click()
  }
  await importBackup(page, good.replace('"version":1', '"version":2'))
  await expect(problem(page)).toContainText("different version of Course Tracker")

  await expect(rows(page)).toHaveCount(TITLES.length + 1)
  await page.reload()
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()

  await openSettings(page)
  await importBackup(page, good)
  await expect(rows(page)).toHaveCount(2)
  await expect(problem(page)).toHaveCount(0)
})

test("a crafted file can't run code, in what is shown or in what is kept", async ({ page }) => {
  await openSettings(page)
  const html =
    '<p>Safe<img src="x" onerror="window.hacked = true"></p><script>window.hacked = true</script><p><a href="javascript:window.hacked = true">Link</a></p><iframe srcdoc="<script>parent.hacked = true</script>"></iframe>'
  const craftedTitle = '<img src="x" onerror="window.hacked = true">'
  await importBackup(page, backup(module({ title: craftedTitle, html }), module({ id: "b", title: "Only an image", html: '<img src="x">' })))

  await expect(rows(page).nth(1)).toContainText("Added")
  await expect(rows(page).nth(2)).toContainText("Empty")
  expect(JSON.parse((await exportBackup(page)).text).modules[0].html).toBe("<p>Safe</p><p>Link</p>")
  await moduleList(page).first().click()
  await expect(page.getByRole("article").getByText("Link")).toBeVisible()
  await expect(page.getByRole("article").locator("img, script, iframe, a")).toHaveCount(0)
  expect(await page.evaluate(() => "hacked" in window)).toBe(false)
})

test("an import that can't be saved says so and replaces nothing", async ({ page }) => {
  await openSettings(page)
  await blockSaving(page)
  await importBackup(page, backup(module({})))
  await expect(problem(page)).toContainText("couldn't be saved")
  await expect(cannotSave(page)).toBeVisible()
  await expect(rows(page)).toHaveCount(TITLES.length + 1)

  await allowSaving(page)
  await importBackup(page, backup(module({})))
  await expect(rows(page)).toHaveCount(2)
  await expect(page.getByRole("alert")).toHaveCount(0)
})

test("a small reminder shows when a Backup is overdue, until one is exported", async ({ page }) => {
  await openSettings(page)
  await expect(page.getByText("No Backup yet")).toBeVisible()
  await expect(reminder(page)).toHaveCount(0)

  await inList(page, "Sandcastle").click()
  await notes(page, "Sandcastle").fill("Mine")
  await openSettings(page)
  await expect(reminder(page)).toBeVisible()
  await exportBackup(page)
  await expect(reminder(page)).toHaveCount(0)

  await page.clock.setFixedTime(new Date("2027-01-07T12:00:00"))
  await page.reload()
  await openSettings(page)
  await expect(reminder(page)).toHaveText("Your last Backup is over two weeks old.")
})

test("importing a Backup clears the message that stored data couldn't be read", async ({ page }) => {
  await openWithStored(page, "damaged")
  await expect(unreadable(page)).toBeVisible()
  await openSettings(page)
  await importBackup(page, backup(module({})))
  await expect(rows(page)).toHaveCount(2)
  await expect(unreadable(page)).toHaveCount(0)
})

test("a Backup too big for the browser is rejected without a warning about other changes", async ({ page }) => {
  await openSettings(page)
  await importBackup(page, backup(module({ notes: "x".repeat(11_000_000) })))
  await expect(problem(page)).toContainText("couldn't be saved")
  await expect(cannotSave(page)).toHaveCount(0)

  await inList(page, "Sandcastle").click()
  await button(page, "Mark as done").click()
  await page.reload()
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
})

test("leaving Settings before a slow file is read cancels the import, so an edit isn't lost", async ({ page }) => {
  await openSettings(page)
  await page.evaluate(() => {
    const original = Blob.prototype.text
    const finish = new Promise<void>((resolve) => Object.assign(window, { finishReading: resolve }))
    Blob.prototype.text = async function () {
      await finish
      return original.call(this)
    }
  })
  await importBackup(page, backup(module({})))
  await button(page, "Edit Pick your path").click()
  await title(page).fill("Choose a path")
  await page.evaluate(() => (window as unknown as { finishReading: () => void }).finishReading())

  await expect(page.getByText("Import cancelled because you left Settings")).toBeVisible()
  await button(page, "Save Module").click()
  await expect(rows(page)).toHaveCount(TITLES.length + 1)
  await expect(rows(page).nth(1)).toContainText("Choose a path")
})
