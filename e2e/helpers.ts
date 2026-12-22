import { expect, type Page } from "@playwright/test"

export const TITLES = [
  "Pick your path",
  "Grill with docs",
  "Prototype and handoff",
  "Spec and tickets",
  "Sandcastle",
  "Code review",
  "The full loop",
]

export const moduleList = (page: Page) => page.getByRole("navigation", { name: "Modules" }).getByRole("button")
export const inList = (page: Page, title: string) => moduleList(page).filter({ hasText: title })
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
export const expectOpen = async (page: Page, title: string) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title)
  await expect(page.locator("[aria-current=page]")).toHaveText(new RegExp(title))
}
