import { expect, test, type Locator, type Page } from "@playwright/test"
import { blockSaving, button, inList, KEY, openSettings, title } from "./helpers"

const toDark = (page: Page) => button(page, "Switch to dark mode")
const toLight = (page: Page) => button(page, "Switch to light mode")
const background = (place: Locator) =>
  place.evaluate((el) => {
    const pixel = document.createElement("canvas").getContext("2d")!
    pixel.fillStyle = getComputedStyle(el).backgroundColor
    pixel.fillRect(0, 0, 1, 1)
    return pixel.getImageData(0, 0, 1, 1).data[0]! < 128 ? "dark" : "light"
  })
const expectTheme = async (page: Page, theme: "light" | "dark") => {
  await expect(theme === "dark" ? toLight(page) : toDark(page)).toBeVisible()
  await expect.poll(() => background(page.locator("body"))).toBe(theme)
}

test("the theme follows the computer until the button is used", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("./")
  await expectTheme(page, "dark")
  await page.emulateMedia({ colorScheme: "light" })
  await expectTheme(page, "light")
  await page.reload()
  await expectTheme(page, "light")
})

for (const [computer, chosen, choose] of [
  ["light", "dark", toDark],
  ["dark", "light", toLight],
] as const) {
  test(`one click chooses ${chosen} on a ${computer} computer, and it is remembered`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: computer })
    await page.goto("./")
    await choose(page).click()
    await expectTheme(page, chosen)
    await page.reload()
    await expectTheme(page, chosen)
    await page.emulateMedia({ colorScheme: chosen })
    await page.emulateMedia({ colorScheme: computer })
    await expectTheme(page, chosen)
  })
}

test("the chosen theme covers every screen, the editor, messages and dialogs", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("./")
  await toDark(page).click()
  await openSettings(page)
  await expectTheme(page, "dark")
  await button(page, "Add Module").click()
  await expectTheme(page, "dark")
  await title(page).fill("Extra")

  await button(page, "Cancel").click()
  expect(await background(page.getByRole("alertdialog"))).toBe("dark")
  await button(page, "Keep editing").click()

  await button(page, "Bold").click()
  await expect(button(page, "Bold")).toHaveAttribute("aria-pressed", "true")
  await expect.poll(() => background(button(page, "Bold"))).toBe("dark")

  await button(page, "Save Module").click()
  const message = page.getByRole("listitem").filter({ hasText: "Module saved" })
  await expect(message).toBeVisible()
  expect(await background(message)).toBe("dark")
  // The message library has colours of its own, which follow this.
  await expect(message.locator("xpath=..")).toHaveAttribute("data-sonner-theme", "dark")
})

test("the chosen theme is there before the app has started", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("./")
  await toDark(page).click()

  let start = () => {}
  const held = new Promise<void>((resolve) => (start = resolve))
  await page.route("**/assets/*.js", async (route) => {
    await held
    await route.continue()
  })
  await page.reload({ waitUntil: "commit" })
  await expect.poll(() => background(page.locator("body"))).toBe("dark")
  await expect(toLight(page)).toHaveCount(0)
  start()
  await expectTheme(page, "dark")
})

test("choosing a theme leaves the learner's data alone", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("./")
  await button(page, "Mark as done").click()
  const stored = () => page.evaluate((key) => localStorage.getItem(key), KEY)
  const before = await stored()
  await toDark(page).click()
  await expectTheme(page, "dark")
  expect(await stored()).toBe(before)
})

test("the button still works when the browser can't save", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.goto("./")
  await blockSaving(page)
  await toDark(page).click()
  await inList(page, "Sandcastle").click()
  await expectTheme(page, "dark")
  await toLight(page).click()
  await expectTheme(page, "light")
})
