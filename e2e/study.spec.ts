import { expect, test, type Page } from "@playwright/test"

const TITLES = [
  "Pick your path",
  "Grill with docs",
  "Prototype and handoff",
  "Spec and tickets",
  "Sandcastle",
  "Code review",
  "The full loop",
]

const moduleList = (page: Page) => page.getByRole("navigation", { name: "Modules" }).getByRole("button")
const inList = (page: Page, title: string) => moduleList(page).filter({ hasText: title })
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
const expectOpen = async (page: Page, title: string) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
  await expect(page.locator("[aria-current=page]")).toHaveText(new RegExp(title))
}

test.beforeEach(({ page }) => page.goto("/"))

test("first use lists the seven Modules in Course order, none Done and none with Content", async ({ page }) => {
  await expect(moduleList(page)).toHaveText(TITLES.map((title) => new RegExp(title)))
  await expect(moduleList(page).getByRole("img", { name: "Done" })).toHaveCount(0)
  await expect(page.getByText("0 of 7 done", { exact: true })).toBeVisible()
  for (const title of TITLES) {
    await inList(page, title).click()
    await expectOpen(page, title)
    await expect(page.getByText("No Content yet")).toBeVisible()
  }
})

test("Previous and Next follow Course order and stop at the ends", async ({ page }) => {
  await expect(button(page, "Previous")).toBeDisabled()
  for (const title of TITLES.slice(1)) {
    await button(page, "Next").click()
    await expectOpen(page, title)
  }
  await expect(button(page, "Next")).toBeDisabled()
  await button(page, "Previous").click()
  await expectOpen(page, "Code review")
  await expect(button(page, "Next")).toBeEnabled()
})

test("the open Module is highlighted in the list", async ({ page }) => {
  const background = (title: string) => inList(page, title).evaluate((el) => getComputedStyle(el).backgroundColor)
  const highlighted = await background("Pick your path")
  const plain = await background("Grill with docs")
  expect(highlighted).not.toBe(plain)
  await button(page, "Next").click()
  await expect.poll(() => background("Grill with docs")).toBe(highlighted)
  await expect.poll(() => background("Pick your path")).toBe(plain)
})

test("the Progress bar fills as Modules are marked Done", async ({ page }) => {
  const filled = () =>
    page.getByRole("progressbar", { name: "Progress" }).evaluate((bar) => {
      const outer = bar.getBoundingClientRect()
      const fill = bar.firstElementChild!.getBoundingClientRect()
      return (fill.right - outer.left) / outer.width
    })
  await expect.poll(filled).toBeCloseTo(0)
  await button(page, "Mark as done").click()
  await expect.poll(filled).toBeCloseTo(1 / 7)
  for (const title of TITLES.slice(1)) {
    await inList(page, title).click()
    await button(page, "Mark as done").click()
  }
  await expect.poll(filled).toBeCloseTo(1)
})

test("each Module opens at the top", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 260 })
  const top = page.getByText("Module 1 of 7")
  await page.getByRole("heading", { level: 1 }).hover()
  await page.mouse.wheel(0, 1000)
  await expect(top).not.toBeInViewport()
  await button(page, "Next").click()
  await expect(page.getByText("Module 2 of 7")).toBeInViewport()
})

test("marking a Module Done stays on it, updates Progress and makes Next the primary button", async ({ page }) => {
  const background = (name: string) => button(page, name).evaluate((el) => getComputedStyle(el).backgroundColor)
  const primary = await background("Mark as done")
  expect(await background("Next")).not.toBe(primary)

  await button(page, "Mark as done").click()

  await expectOpen(page, "Pick your path")
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
  await expect(page.getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuetext", "1 of 7 done")
  await expect(inList(page, "Pick your path").getByRole("img", { name: "Done" })).toBeVisible()
  await expect.poll(() => background("Next")).toBe(primary)
  expect(await background("Mark as not done")).not.toBe(primary)
})

test("a Done Module can be marked not Done", async ({ page }) => {
  await button(page, "Mark as done").click()
  await button(page, "Mark as not done").click()
  await expect(page.getByText("0 of 7 done", { exact: true })).toBeVisible()
  await expect(moduleList(page).getByRole("img", { name: "Done" })).toHaveCount(0)
  await expect(button(page, "Mark as done")).toBeVisible()
})

test("moving to another Module never changes what is Done", async ({ page }) => {
  await button(page, "Next").click()
  await button(page, "Mark as done").click()
  await button(page, "Next").click()
  await button(page, "Previous").click()
  await inList(page, "Sandcastle").click()
  await expect(page.getByText("1 of 7 done", { exact: true })).toBeVisible()
  await expect(moduleList(page).filter({ has: page.getByRole("img", { name: "Done" }) })).toHaveText([/Grill with docs/])
})

test("Done marks survive a reload, which opens the first Module that isn't Done", async ({ page }) => {
  await button(page, "Mark as done").click()
  await inList(page, "Prototype and handoff").click()
  await button(page, "Mark as done").click()
  await page.reload()
  await expect(page.getByText("2 of 7 done", { exact: true })).toBeVisible()
  await expectOpen(page, "Grill with docs")
})

test("opens on the first Module when all are Done", async ({ page }) => {
  for (const title of TITLES) {
    await inList(page, title).click()
    await button(page, "Mark as done").click()
  }
  await expect(page.getByText("7 of 7 done", { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText("7 of 7 done", { exact: true })).toBeVisible()
  await expectOpen(page, "Pick your path")
})

test("follows the system's light or dark mode, in the design's colours and font", async ({ page }) => {
  // The design's colours, painted by the browser so that they compare whatever the notation.
  const painted = (color: string) =>
    page.evaluate((color) => {
      const context = document.createElement("canvas").getContext("2d")!
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      return [...context.getImageData(0, 0, 1, 1).data]
    }, color)
  const style = (property: "backgroundColor" | "color") =>
    page.locator("body").evaluate((el, property) => getComputedStyle(el)[property], property)

  await page.emulateMedia({ colorScheme: "light" })
  expect(await painted(await style("backgroundColor"))).toEqual([255, 255, 255, 255])
  expect(await painted(await style("color"))).toEqual([0, 0, 0, 255])

  await page.emulateMedia({ colorScheme: "dark" })
  expect(await painted(await style("backgroundColor"))).toEqual(await painted("oklch(0.145 0 0)"))
  expect(await painted(await style("color"))).toEqual(await painted("oklch(0.985 0 0)"))

  const geistLoaded = () =>
    page.evaluate(() => [...document.fonts].some((f) => f.family.includes("Geist") && f.status === "loaded"))
  await expect.poll(geistLoaded).toBe(true)
})
