import { expect, type Page } from "@playwright/test"
import {
  animationsDone,
  blockSaving,
  button,
  cannotSave,
  expectOpen,
  FULL_CONTENT,
  heading,
  inList,
  menu,
  notes,
  openMenu,
  openSettings,
  PHONE,
  rows,
  serveCourse,
  TABLET,
  test,
  title,
  warning,
} from "./helpers"

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true })
const LONG = `A very long title ${"with many words ".repeat(5)}${"unbroken".repeat(8)}`

test.describe("on a phone", () => {
  test.use({ viewport: PHONE, hasTouch: true })

  test.beforeEach(async ({ page }) => {
    await serveCourse(page, [
      { id: "one", title: "Lesson one", html: FULL_CONTENT },
      { id: "two", title: LONG, html: "" },
      { id: "three", title: "Lesson three", html: "" },
    ])
    await page.goto("./")
  })

  test("the menu opens from a button and closes after choosing", async ({ page }) => {
    await expect(heading(page)).toHaveText("Lesson one")
    await expect(page.getByRole("navigation", { name: "Modules" })).toHaveCount(0)

    await openMenu(page)
    await inList(page, "Lesson three").click()
    await expect(menu(page)).toHaveCount(0)
    await expect(heading(page)).toHaveText("Lesson three")

    await openMenu(page)
    await button(page, "Settings").click()
    await expect(menu(page)).toHaveCount(0)
    await expect(heading(page)).toHaveText("Settings")

    await openMenu(page)
    await button(page, "Close menu").click()
    await expect(menu(page)).toHaveCount(0)
  })

  test("the menu keeps focus inside, and gives it back when closed", async ({ page }) => {
    await button(page, "Open menu").focus()
    await page.keyboard.press("Enter")
    await expect(menu(page)).toBeVisible()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab")
      expect(await menu(page).evaluate((el) => el.contains(document.activeElement))).toBe(true)
    }
    await page.keyboard.press("Escape")
    await expect(menu(page)).toHaveCount(0)
    await expect(button(page, "Open menu")).toBeFocused()
  })

  test("leaving unsaved changes from the menu asks first", async ({ page }) => {
    await button(page, "Open menu").click()
    await openSettings(page)
    await button(page, "Add Module").click()
    await title(page).fill("Extra")

    await openMenu(page)
    await inList(page, "Lesson three").click()
    await expect(button(page, "Keep editing")).toBeFocused()
    await button(page, "Keep editing").click()
    await expect(warning(page)).toHaveCount(0)
    await expect(menu(page)).toHaveCount(0)
    await expect(title(page)).toHaveValue("Extra")
    await expect(button(page, "Open menu")).toBeFocused()

    await openMenu(page)
    await inList(page, "Lesson three").click()
    await button(page, "Leave without saving").click()
    await expect(menu(page)).toHaveCount(0)
    await expect(heading(page)).toHaveText("Lesson three")
  })

  test("Previous and Next show only arrows, and keep their names", async ({ page }) => {
    for (const name of ["Previous", "Next"]) expect((await button(page, name).boundingBox())!.width).toBeLessThan(60)
    await button(page, "Next").click()
    await expect(heading(page)).toHaveText(LONG)
    await button(page, "Previous").click()
    await expect(heading(page)).toHaveText("Lesson one")
  })

  test("Progress and the theme button are in reach without the menu", async ({ page }) => {
    await expect(page.getByText("0 of 3 done", { exact: true })).toBeVisible()
    await button(page, "Mark as done").click()
    await expect(page.getByText("1 of 3 done", { exact: true })).toBeVisible()
    await button(page, "Switch to dark mode").click()
    await expect(button(page, "Switch to light mode")).toBeVisible()
  })

  test("nothing scrolls sideways or is too small to press, on any screen", async ({ page }) => {
    const check = async () => {
      await animationsDone(page)
      // Every box that scrolls or cuts off what it holds, apart from the ones made to.
      const tooWide = () =>
        page.evaluate(() =>
          [document.documentElement, ...document.querySelectorAll("body *")]
            .filter((el) => !el.closest("pre, input, [data-slot=table-container], [class*=sr-only]"))
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .filter((el) => el === document.documentElement || getComputedStyle(el).overflowX !== "visible")
            .filter((el) => getComputedStyle(el).textOverflow !== "ellipsis")
            .map((el) => el.outerHTML.slice(0, 120))
        )
      expect(await tooWide()).toEqual([])
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("button, input:not([type=file])")]
          .filter((el) => el.checkVisibility())
          .filter((el) => el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44)
          .map((el) => el.outerHTML.slice(0, 120))
      )
      expect(small).toEqual([])
    }
    await check()
    await tab(page, "Notes").click()
    await expect(notes(page, "Lesson one")).toBeVisible()
    await check()
    await button(page, "Next").click()
    await expect(button(page, "Add Content")).toBeVisible()
    await check()
    await openMenu(page)
    await check()
    await openSettings(page)
    await expect(menu(page)).toHaveCount(0)
    await check()
    await button(page, `Delete ${LONG}`).click()
    await expect(page.getByRole("alertdialog")).toBeVisible()
    await check()
    await button(page, "Cancel").click()
    await button(page, "Edit Lesson one").click()
    await title(page).fill(LONG)
    await button(page, "Save Module").click()
    await button(page, `Edit ${LONG}`).first().click()
    // All three fit in one row.
    const top = async (name: string) => (await button(page, name).boundingBox())!.y
    expect(await top("Restore original")).toBe(await top("Save Module"))
    await check()
    await blockSaving(page)
    await button(page, "Save Module").click()
    await expect(cannotSave(page)).toBeVisible()
    await check()
  })

  test("the Settings table scrolls inside its own box", async ({ page }) => {
    await button(page, "Open menu").click()
    await openSettings(page)
    await button(page, "Delete Lesson one").click()
    await button(page, "Delete Module").click()
    await expect(rows(page)).toHaveCount(3)
    const box = page.locator("[data-slot=table-container]")
    await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    expect(await page.evaluate(() => scrollX)).toBe(0)
  })

  test("a dialog with a very long title still shows its buttons", async ({ page }) => {
    await openMenu(page)
    await openSettings(page)
    await button(page, "Edit Lesson one").click()
    await title(page).fill("Many words ".repeat(70).trim())
    await button(page, "Save Module").click()
    await button(page, `Delete ${"Many words ".repeat(70).trim()}`).click()
    await expect(button(page, "Cancel")).toBeFocused()
    await expect(button(page, "Cancel")).toBeInViewport({ ratio: 1 })
    await page.getByRole("alertdialog").getByRole("heading").evaluate((el) => el.scrollIntoView())
    await animationsDone(page)
    expect((await page.getByRole("alertdialog").boundingBox())!.y).toBeGreaterThan(0)
  })

  test("messages don't cover the bar at the bottom", async ({ page }) => {
    await button(page, "Open menu").click()
    await openSettings(page)
    await button(page, "Edit Lesson one").click()
    await title(page).fill("Changed")
    const bar = (await button(page, "Save Module").boundingBox())!
    await button(page, "Save Module").click()
    const message = page.getByRole("listitem").filter({ hasText: "Module saved" })
    await expect(message).toBeVisible()
    await expect.poll(async () => {
      const box = (await message.boundingBox())!
      return box.y + box.height <= bar.y
    }).toBe(true)
  })
})

test.describe("on a narrow screen", () => {
  test.use({ viewport: TABLET })

  test("Content and Notes are two tabs, and Notes are kept between them", async ({ page }) => {
    await page.goto("./")
    await expect(tab(page, "Content")).toHaveAttribute("aria-selected", "true")
    await expect(heading(page)).toBeVisible()
    await expect(notes(page, "Pick your path")).toBeHidden()

    // By keyboard.
    await tab(page, "Content").focus()
    await page.keyboard.press("ArrowRight")
    await expect(tab(page, "Notes")).toBeFocused()
    await expect(heading(page)).toBeHidden()
    await page.keyboard.press("Tab")
    await expect(notes(page, "Pick your path")).toBeFocused()
    await page.keyboard.type("From a tablet")
    await tab(page, "Content").click()
    await expect(notes(page, "Pick your path")).toBeHidden()
    await tab(page, "Notes").click()
    await expect(notes(page, "Pick your path")).toHaveValue("From a tablet")

    // The next Module starts with its Content.
    await button(page, "Next").click()
    await expectOpen(page, "Grill with docs")
  })

  test("the layout follows the width, and Notes come along", async ({ page }) => {
    await page.goto("./")
    await tab(page, "Notes").click()
    await notes(page, "Pick your path").fill("Kept")
    await page.setViewportSize({ width: 1100, height: 800 })
    await expect(page.getByRole("tab")).toHaveCount(0)
    await expect(heading(page)).toBeVisible()
    await expect(notes(page, "Pick your path")).toHaveValue("Kept")
    await page.setViewportSize({ width: 1099, height: 800 })
    await expect(page.getByRole("tab")).toHaveCount(2)
    await expect(button(page, "Settings")).toBeVisible()
    await page.setViewportSize({ width: 767, height: 800 })
    await expect(button(page, "Settings")).toHaveCount(0)
    await openMenu(page)
    await page.setViewportSize({ width: 768, height: 800 })
    await expect(menu(page)).toHaveCount(0)
    await expect(button(page, "Settings")).toBeVisible()
    // It stays closed when a phone is turned back.
    await page.setViewportSize({ width: 767, height: 800 })
    await expect(button(page, "Open menu")).toBeVisible()
    await expect(menu(page)).toHaveCount(0)
  })
  test("turning a tablet keeps the place in the Notes", async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 })
    await page.goto("./")
    await notes(page, "Pick your path").click()
    await page.keyboard.type("Before")
    await page.setViewportSize({ width: 820, height: 1180 })
    await expect(tab(page, "Notes")).toHaveAttribute("aria-selected", "true")
    await expect(notes(page, "Pick your path")).toBeFocused()
    await page.keyboard.type(" and after")
    await page.setViewportSize({ width: 1180, height: 820 })
    await expect(page.getByRole("tab")).toHaveCount(0)
    await expect(notes(page, "Pick your path")).toBeFocused()
    await expect(notes(page, "Pick your path")).toHaveValue("Before and after")
  })

  test("a dialog gives focus to the page when its button is gone", async ({ page }) => {
    await page.goto("./")
    await openSettings(page)
    await button(page, "Add Module").click()
    await title(page).fill("Extra")
    await inList(page, "Sandcastle").click()
    await expect(warning(page)).toBeVisible()
    await page.setViewportSize({ width: 700, height: 800 })
    await expect(page.locator("header")).toBeAttached()
    await button(page, "Keep editing").click()
    await expect(page.getByRole("main")).toBeFocused()
  })
})
