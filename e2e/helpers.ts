import { test as base, expect, type BrowserContext, type Page } from "@playwright/test"
import type { Course } from "../src/tracker"

export const TITLES = [
  "Pick your path",
  "Grill with docs",
  "Prototype and handoff",
  "Spec and tickets",
  "Sandcastle",
  "Code review",
  "The full loop",
]

/** The course file, whose name changes with its text. */
export const COURSE_FILE = /\/course-[^/]*\.json$/

/** From now on, the app gets this course instead of the one in the repo. */
export const serveCourse = (target: BrowserContext | Page, modules: Course["modules"]) =>
  target.route(COURSE_FILE, (route) => route.fulfill({ json: { version: 1, modules } }))

/** Starts with seven Modules without Content, whatever the course in the repo holds, so that the course can change freely. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await serveCourse(
      context,
      TITLES.map((title, i) => ({ id: `start-${i + 1}`, title, html: "" }))
    )
    await use(context)
  },
})

export const moduleList = (page: Page) => page.getByRole("navigation", { name: "Modules" }).getByRole("button")
export const inList = (page: Page, title: string | RegExp) => moduleList(page).filter({ hasText: title })
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
export const expectOpen = async (page: Page, title: string) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
  await expect(page.locator("[aria-current=page]")).toHaveText(new RegExp(title))
}

/** The browser refuses to save until `allowSaving`. */
export const blockSaving = (page: Page) =>
  page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError")
    }
    Object.assign(window, { allowSaving: () => (Storage.prototype.setItem = original) })
  })
export const allowSaving = (page: Page) =>
  page.evaluate(() => (window as unknown as { allowSaving: () => void }).allowSaving())
export const cannotSave = (page: Page) => page.getByRole("alert").filter({ hasText: "This browser can't save" })
export const unreadable = (page: Page) => page.getByRole("alert").filter({ hasText: "Your saved data couldn't be read" })

export const heading = (page: Page) => page.getByRole("heading", { level: 1 })
export const title = (page: Page) => page.getByLabel("Title")
export const rows = (page: Page) => page.getByRole("table", { name: "Modules" }).getByRole("row")
export const openSettings = async (page: Page) => {
  await button(page, "Settings").click()
  await expect(heading(page)).toHaveText("Settings")
}
export const warning = (page: Page) => page.getByRole("alertdialog", { name: "Leave without saving?" })

export const KEY = "course-tracker"
export const openWithStored = async (page: Page, stored: string) => {
  await page.goto("./")
  await page.evaluate(([key, stored]) => localStorage.setItem(key!, stored!), [KEY, stored])
  await page.reload()
}

/** The red, green, blue and alpha that the browser paints for a CSS colour. */
export const painted = (page: Page, color: string) =>
  page.evaluate((color) => {
    const context = document.createElement("canvas").getContext("2d")!
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    return [...context.getImageData(0, 0, 1, 1).data]
  }, color)

export const notes = (page: Page, module: string) => page.getByRole("textbox", { name: `Notes for ${module}` })
