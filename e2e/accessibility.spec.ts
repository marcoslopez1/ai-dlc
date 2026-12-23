import AxeBuilder from "@axe-core/playwright"
import { expect, type Page } from "@playwright/test"
import {
  animationsDone,
  blockSaving,
  button,
  cannotSave,
  COURSE_FILE,
  FULL_CONTENT,
  heading,
  inList,
  notes,
  openMenu,
  openSettings,
  openWithStored,
  painted,
  PHONE,
  rows,
  serveCourse,
  TABLET,
  test,
  title,
  unreadable,
  warning,
} from "./helpers"

const WIDE = { width: 1280, height: 720 }
const content = (page: Page) => page.getByRole("textbox", { name: "Content" })

test.beforeEach(({ page }) =>
  serveCourse(page, [
    { id: "one", title: "Lesson one", html: FULL_CONTENT },
    { id: "two", title: "Lesson two", html: "" },
  ])
)

/** WCAG A and AA, which include text contrast. */
const expectAccessible = async (page: Page) => {
  await animationsDone(page)
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze()
  const found = violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.html} ${node.failureSummary}`))
  expect(found).toEqual([])
}

for (const colorScheme of ["light", "dark"] as const) {
  for (const [name, viewport] of Object.entries({ phone: PHONE, tablet: TABLET, computer: WIDE })) {
    test.describe(`in ${colorScheme} mode on a ${name}`, () => {
      test.use({ colorScheme, viewport })
      const phone = viewport === PHONE
      const toSettings = async (page: Page) => {
        if (phone) await openMenu(page)
        await openSettings(page)
      }

      test("Study passes the accessibility check", async ({ page }) => {
        await page.goto("./")
        await button(page, "Mark as done").click()
        await expect(page.getByRole("article").getByText("Done")).toBeVisible()
        await expectAccessible(page)
        if (viewport !== WIDE) {
          await page.getByRole("tab", { name: "Notes" }).click()
          await expect(notes(page, "Lesson one")).toBeVisible()
          await expectAccessible(page)
        }
        if (phone) {
          await openMenu(page)
          await expectAccessible(page)
          await page.keyboard.press("Escape")
        }
        await button(page, "Next").click()
        await expect(button(page, "Add Content")).toBeVisible()
        await expectAccessible(page)
      })

      test("Settings and its messages pass the accessibility check", async ({ page }) => {
        await page.goto("./")
        await button(page, "Mark as done").click()
        await toSettings(page)
        await button(page, "Duplicate Lesson one").click()
        await expect(page.getByText("Duplicated Lesson one")).toBeVisible()
        await page
          .getByLabel("Backup file")
          .setInputFiles({ name: "wrong.json", mimeType: "application/json", buffer: Buffer.from("wrong") })
        await expect(page.getByRole("alert")).toBeVisible()
        await expectAccessible(page)
        await button(page, "Delete Lesson two").click()
        await expect(page.getByRole("alertdialog")).toBeVisible()
        await expectAccessible(page)
        await button(page, "Cancel").click()
        await button(page, "Import Backup").click()
        await expect(page.getByRole("alertdialog")).toBeVisible()
        await expectAccessible(page)
      })

      test("Edit a Module passes the accessibility check", async ({ page }) => {
        await page.goto("./")
        await toSettings(page)
        // Only a changed Module can be restored.
        await button(page, "Edit Lesson one").click()
        await title(page).fill("Renamed")
        await button(page, "Save Module").click()
        await button(page, "Edit Renamed").click()
        await content(page).getByText("bold").click()
        await expect(button(page, "Bold")).toHaveAttribute("aria-pressed", "true")
        await expectAccessible(page)
        await blockSaving(page)
        await title(page).fill("Changed")
        await button(page, "Save Module").click()
        await expect(cannotSave(page)).toBeVisible()
        await expectAccessible(page)
        await button(page, "Restore original").click()
        await title(page).fill("Changed again")
        await button(page, "Cancel").click()
        await expect(warning(page)).toBeVisible()
        await expectAccessible(page)
      })

      test("the empty and error screens pass the accessibility check", async ({ page }) => {
        const empty = { version: 1, modules: [], originals: [], lastBackupAt: null }
        await serveCourse(page, [])
        await openWithStored(page, JSON.stringify(empty))
        await expect(heading(page)).toHaveText("No Modules yet")
        await expectAccessible(page)
        await toSettings(page)
        await expectAccessible(page)

        await openWithStored(page, "broken")
        await expect(unreadable(page)).toBeVisible()
        await expectAccessible(page)

        await page.route(COURSE_FILE, (route) => route.abort())
        await page.reload()
        await expect(button(page, "Reload")).toBeVisible()
        await expectAccessible(page)
      })
    })
  }
}

/** Presses Tab until focus comes round again, and returns the names of what it reached. Fails where focus can't be seen. */
const tabThrough = async (page: Page) => {
  const reached: string[] = []
  await expect(button(page, "Settings")).toBeVisible()
  // Back to the top of the page.
  await page.evaluate(() => {
    document.body.tabIndex = -1
    document.body.focus()
    document.body.removeAttribute("tabindex")
  })
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab")
    await animationsDone(page)
    const at = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return
      // The editor shows it on the box around it.
      const visible = [el, el.closest(".focus-within\\:border-ring")].some((el) => {
        if (!el) return false
        const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(el)
        return (outlineStyle !== "none" && outlineWidth !== "0px") || /\b[2-9]px\b/.test(boxShadow)
      })
      const label = el.getAttribute("aria-label") ?? document.getElementById(el.getAttribute("aria-labelledby") ?? "")?.textContent
      return { name: label ?? (el instanceof HTMLInputElement ? el.labels?.[0]?.textContent : el.textContent) ?? "", visible }
    })
    if (!at) break
    expect(at, `focus on ${at.name} can be seen`).toMatchObject({ visible: true })
    reached.push(at.name.trim())
  }
  return reached
}

test("everything can be reached by keyboard, in order, with visible focus", async ({ page }) => {
  await page.goto("./")
  const sidebar = ["Switch to dark mode", "1Lesson one", "2Lesson two", "Settings"]
  expect(await tabThrough(page)).toEqual([
    ...sidebar,
    "Content",
    "link",
    "Code",
    "Notes for Lesson one",
    "Mark as done",
    "Next",
  ])

  await inList(page, "Lesson one").focus()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(heading(page)).toHaveText("Settings")
  expect(await tabThrough(page)).toEqual([
    ...sidebar,
    "Add Module",
    "Move Lesson one down",
    "Edit Lesson one",
    "Duplicate Lesson one",
    "Delete Lesson one",
    "Move Lesson two up",
    "Edit Lesson two",
    "Duplicate Lesson two",
    "Delete Lesson two",
    "Export Backup",
    "Import Backup",
    "Export course",
  ])

  await button(page, "Edit Lesson one").focus()
  await page.keyboard.press("Enter")
  await expect(title(page)).toBeFocused()
  expect(await tabThrough(page)).toEqual([
    ...sidebar,
    "Title",
    "Heading",
    "Bold",
    "Bulleted list",
    "Numbered list",
    "Code block",
    "Content",
    "Cancel",
    "Save Module",
  ])
})

test("a Module can be written and saved by keyboard, and Tab leaves a list as it is", async ({ page }) => {
  await page.goto("./")
  await openSettings(page)
  await button(page, "Add Module").focus()
  await page.keyboard.press("Enter")
  await page.keyboard.type("By keyboard")
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab")
  await expect(button(page, "Bulleted list")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(content(page)).toBeFocused()
  await page.keyboard.type("First")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Second")

  await page.keyboard.press("Shift+Tab")
  await expect(button(page, "Code block")).toBeFocused()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await expect(button(page, "Cancel")).toBeFocused()
  await expect(content(page).locator(":scope > ul > li")).toHaveText(["First", "Second"])
  await page.keyboard.press("Tab")
  await page.keyboard.press("Enter")
  await expect(rows(page).last()).toContainText("By keyboardAdded")
})

test("dialogs keep focus inside", async ({ page }) => {
  await page.goto("./")
  await openSettings(page)
  await button(page, "Import Backup").focus()
  await page.keyboard.press("Enter")
  await expect(button(page, "Cancel")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(button(page, "Choose Backup file")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(button(page, "Cancel")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(button(page, "Import Backup")).toBeFocused()
})

test("Progress, Done marks and messages are announced", async ({ page }) => {
  await page.goto("./")
  await button(page, "Mark as done").click()
  await expect(page.getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuetext", "1 of 2 done")
  await expect(inList(page, "Lesson one").getByRole("img", { name: "Done" })).toBeVisible()
  await openSettings(page)
  await button(page, "Duplicate Lesson one").click()
  await expect(page.locator("[aria-live=polite]").getByText("Duplicated Lesson one")).toBeVisible()
})

test("text keeps its contrast under the mouse", async ({ page }) => {
  await page.goto("./")
  await inList(page, "Lesson two").hover()
  const number = inList(page, "Lesson two").getByText("2", { exact: true })
  const contrast = async () => {
    const color = await number.evaluate((el) => getComputedStyle(el).color)
    const behind = await inList(page, "Lesson two").evaluate((el) => getComputedStyle(el).backgroundColor)
    const light = async (color: string) => {
      const [r, g, b] = (await painted(page, color)).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05
    }
    const [a, b] = [await light(color), await light(behind)]
    return Math.max(a, b) / Math.min(a, b)
  }
  await expect.poll(contrast).toBeGreaterThanOrEqual(4.5)
})

test("focus stays in place when a button that was pressed can't be pressed again", async ({ page }) => {
  await page.goto("./")
  await button(page, "Next").focus()
  await page.keyboard.press("Enter")
  await expect(heading(page)).toHaveText("Lesson two")
  await expect(button(page, "Previous")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(heading(page)).toHaveText("Lesson one")
  await expect(button(page, "Next")).toBeFocused()
})

test("leaving the edit page returns focus to the button for that Module", async ({ page }) => {
  await page.goto("./")
  await openSettings(page)
  await button(page, "Edit Lesson two").click()
  await button(page, "Cancel").click()
  await expect(button(page, "Edit Lesson two")).toBeFocused()

  await button(page, "Edit Lesson two").click()
  await title(page).fill("Changed")
  await button(page, "Cancel").click()
  await button(page, "Leave without saving").click()
  await expect(button(page, "Edit Lesson two")).toBeFocused()

  await button(page, "Edit Lesson two").click()
  await title(page).fill("Changed")
  await button(page, "Save Module").click()
  await expect(button(page, "Edit Changed")).toBeFocused()

  await button(page, "Add Module").click()
  await button(page, "Cancel").click()
  await expect(button(page, "Add Module")).toBeFocused()

  // From the sidebar, focus stays there.
  await button(page, "Add Module").click()
  await title(page).fill("Extra")
  await inList(page, "Lesson one").click()
  await button(page, "Leave without saving").click()
  await expect(heading(page)).toHaveText("Lesson one")
  await expect(inList(page, "Lesson one")).toBeFocused()
})
