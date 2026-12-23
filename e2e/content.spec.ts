import { readFileSync } from "node:fs"
import { expect, type Page } from "@playwright/test"
import { button, expectOpen, heading, inList, notes, openSettings, openWithStored, rows, title, warning, test } from "./helpers"

const sampleEmail = readFileSync(new URL("./fixtures/sample-email.html", import.meta.url), "utf8")
const editor = (page: Page) => page.getByRole("textbox", { name: "Content" })
const shownContent = (page: Page) => page.getByRole("article")

const editContent = async (page: Page, module = "Pick your path") => {
  await openSettings(page)
  await button(page, `Edit ${module}`).click()
  await editor(page).click()
}
/** Copies to the browser's clipboard and presses the paste keys. The browser removes scripts from what is copied. */
const paste = async (page: Page, html: string) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.evaluate(
    (html) => navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }) })]),
    html
  )
  await page.keyboard.press("ControlOrMeta+V")
}
/** Hands HTML to the editor exactly as written, scripts included. */
const pasteRaw = (page: Page, html: string) =>
  editor(page).evaluate((el, html) => {
    const clipboardData = new DataTransfer()
    clipboardData.setData("text/html", html)
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }))
  }, html)
const saveAndRead = async (page: Page, module = "Pick your path") => {
  await button(page, "Save Module").click()
  await inList(page, module).click()
  await expectOpen(page, module)
}
const storeContent = async (page: Page, html: string) => {
  const modules = [{ id: "a", title: "Pick your path", html, notes: "My notes", done: false }]
  await openWithStored(page, JSON.stringify({ version: 1, modules, lastBackupAt: null }))
}

test.beforeEach(({ page }) => page.goto("./"))

test("a messy lesson email keeps its formatting when pasted, saved, read and reloaded", async ({ page }) => {
  await editContent(page)
  await paste(page, sampleEmail)
  const expectSampleEmail = async (place: ReturnType<typeof shownContent>) => {
    await expect(place.getByRole("heading", { name: "Sample lesson email" })).toBeVisible()
    await expect(place.getByRole("heading", { name: "Install it" })).toBeVisible()
    await expect(place.locator("strong")).toHaveText("one small task")
    await expect(place.locator("pre")).toHaveText("npx example@latest init\nnpx example add button", { useInnerText: true })
    await expect(place.locator("ul > li > ul > li")).toHaveText("and it is not empty")
    await expect(place.locator("ol > li")).toHaveText(["First step", "Second step"])
    await expect(place.locator("li code")).toHaveText("config.json")
    await expect(place.locator("img, table, [style]")).toHaveCount(0)
  }
  await expectSampleEmail(editor(page))
  await saveAndRead(page)
  await expectSampleEmail(shownContent(page))
  await page.reload()
  await expectSampleEmail(shownContent(page))

  await openSettings(page)
  await expect(rows(page).nth(1)).toHaveText(/^1Pick your pathAdded/)
})

test("quotes are kept, and code with one element per line stays one block", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<blockquote>Keep it small</blockquote>
     <pre><div>if (ready) {</div><div>  go()</div><div><br></div><div>}</div></pre><pre>one<br>two</pre><pre><span style="display:block">a</span><span style="display:block">b</span></pre>`
  )
  await saveAndRead(page)
  await expect(shownContent(page).locator("blockquote")).toHaveText("Keep it small")
  expect(await shownContent(page).locator("pre").allTextContents()).toEqual(["if (ready) {\n  go()\n\n}", "one\ntwo", "a\nb"])
})

test("the blank space of an email's layout is left out", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<table><tr><td>&nbsp;</td></tr><tr><td><img src="x.png"></td></tr><tr><td><p>First</p><p><br></p><p>Second</p></td></tr></table>`
  )
  await saveAndRead(page)
  await expect(shownContent(page).locator("p")).toHaveText(["First", "Second"])
})

test("text in an email's table cells and centred parts stays apart", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<table><tr><td>Tool</td><td>Use</td></tr><tr><td><table><tr><td>Inner</td></tr></table></td><td>B</td></tr></table>
     <center>One</center><center>Two</center><span style="display: block">Three</span><span style="display:block">Four</span>`
  )
  await saveAndRead(page)
  const texts = ["Tool", "Use", "Inner", "B", "One", "Two", "Three", "Four"]
  await expect(shownContent(page).locator("p")).toHaveText(texts)
})

test("links and code that an email shows on lines of their own stay apart", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<p><a href="https://a.co/" style="display:block">1. Setup</a><a href="https://b.co/" style="display:block">2. Build</a></p>
     <pre><code style="display:block">a</code><code style="display:block">b</code></pre>
     <code style="display:block;white-space:pre">if (a) {\n  go()\n}</code>`
  )
  await saveAndRead(page)
  await expect(shownContent(page).locator("p")).toHaveText(["1. Setup", "2. Build"])
  await expect(shownContent(page).getByRole("link")).toHaveText(["1. Setup", "2. Build"])
  expect(await shownContent(page).locator("pre").allTextContents()).toEqual(["a\nb", "if (a) {\n  go()\n}"])
})

test("bold set on an email's layout is kept", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<table><tr><th>Head</th><td style="font-weight:bold">Cell</td><td>Plain</td></tr></table>
     <center style="font-weight:700">Centre</center><span style="display:block;font-weight:bold">Step</span>`
  )
  await saveAndRead(page)
  await expect(shownContent(page).locator("p")).toHaveText(["Head", "Cell", "Plain", "Centre", "Step"])
  await expect(shownContent(page).locator("strong")).toHaveText(["Head", "Cell", "Centre", "Step"])
})

test("an email's hidden preview text is left out", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, `<div style="display:none">Preview</div><div>&nbsp;&zwnj;&nbsp;&#847;&shy;</div><p>Hi</p>`)
  await saveAndRead(page)
  await expect(shownContent(page).locator("p")).toHaveText(["Hi"])
})

for (const [name, selector] of [
  ["Heading", "h2"],
  ["Code block", "pre"],
] as const) {
  test(`the ${name} button works across list items and quotes`, async ({ page }) => {
    await editContent(page)
    await pasteRaw(page, "<ul><li>a</li><li>b</li></ul><blockquote>c</blockquote>")
    await page.keyboard.press("ControlOrMeta+A")
    const toggle = button(page, name)
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(editor(page).locator(`li > ${selector}, blockquote > ${selector}`)).toHaveText(["a", "b", "c"])
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await expect(editor(page).locator("li > p, blockquote > p")).toHaveText(["a", "b", "c"])
  })
}

test("blank lines take the same space when read as in the editor", async ({ page }) => {
  await storeContent(page, "<h2></h2><p>a<br></p><p></p><pre><code>b\n</code></pre><pre><code></code></pre><p>c</p>")
  const heights = async (place: ReturnType<typeof shownContent>) => {
    await expect(place.locator("h2, p, pre")).toHaveCount(6)
    return place.locator("h2, p, pre").evaluateAll((all) => all.map((el) => el.clientHeight))
  }
  const read = await heights(shownContent(page))
  await editContent(page)
  expect(read).toEqual(await heights(editor(page)))
})

test("a formatted space between words is kept", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, "<p>one<b> </b>two<strong>&nbsp;</strong>three</p>")
  await saveAndRead(page)
  await expect(shownContent(page).locator("p")).toHaveText("one two three")
})

test("inline code can also be a link or bold", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, `<p><a href="https://example.com/a"><code>npx foo</code></a> <strong><code>npm i</code></strong></p>`)
  await saveAndRead(page)
  await expect(shownContent(page).getByRole("link").locator("code")).toHaveText("npx foo")
  await expect(shownContent(page).locator("strong", { hasText: "npm i" })).toBeVisible()
  await expect(shownContent(page).locator("code")).toHaveText(["npx foo", "npm i"])
})

test("list items can start with a code block or a heading", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, "<ol><li>Run<pre>npm i</pre></li><li><pre>npm t</pre></li><li><h3>Head</h3><p>text</p></li></ol>")
  await saveAndRead(page)
  await expect(shownContent(page).locator("ol")).toHaveCount(1)
  await expect(shownContent(page).locator("ol > li")).toHaveText(["Runnpm i", "npm t", "Headtext"])
})

test("typed blank lines and spaces look the same when read, and reopening them isn't a change", async ({ page }) => {
  await editContent(page)
  await page.keyboard.type("One")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await page.keyboard.type("Two    spaced")
  const look = (place: ReturnType<typeof shownContent>) =>
    place.locator("p").evaluateAll((all) =>
      all.map((p) => {
        const text = document.createRange()
        text.selectNodeContents(p)
        return [p.clientHeight, p.textContent && Math.round(text.getBoundingClientRect().width)]
      })
    )
  const inEditor = await look(editor(page))
  await saveAndRead(page)
  expect(await look(shownContent(page))).toEqual(inEditor)

  await editContent(page)
  await page.keyboard.type("x")
  await page.keyboard.press("Backspace")
  await button(page, "Cancel").click()
  await expect(heading(page)).toHaveText("Settings")
})

test("only web and email links are kept, and they open in a new tab", async ({ page }) => {
  await editContent(page)
  await pasteRaw(
    page,
    `<p><a href="https://example.com/a" target="_self" class="fixed inset-0" rel="opener">web</a>
     <a href="mailto:me@example.com">email</a> <a href="javascript:alert(1)">script</a> <a href="/relative">relative</a>
     <a href="ftp://example.com">ftp</a> <a href="data:text/html,hi">data</a></p>`
  )
  await saveAndRead(page)
  await expect(shownContent(page).getByRole("link")).toHaveText(["web", "email"])
  await expect(shownContent(page)).toContainText("script relative ftp data")
  const web = shownContent(page).getByRole("link", { name: "web" })
  await expect(web).toHaveAttribute("target", "_blank")
  await expect(web).toHaveAttribute("rel", /noopener/)
  await expect(web).not.toHaveAttribute("class")
})

const unsafe = `<p onclick="window.ran = 1" style="position:fixed">Safe text</p><img src="x" onerror="window.ran = 1">
  <script>window.ran = 1</script><svg onload="window.ran = 1"></svg><iframe srcdoc="<script>parent.ran = 1</script>"></iframe>
  <a href="javascript:window.ran = 1">Bad link</a>`
const expectSafe = async (page: Page) => {
  await expect(shownContent(page)).toContainText("Safe text")
  await expect(shownContent(page).locator("img, script, svg:not(.lucide), iframe, a, [onclick], [style]")).toHaveCount(0)
  expect(await page.evaluate(() => "ran" in window)).toBe(false)
}

test("scripts and unsafe markup never run when pasted", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, unsafe)
  await saveAndRead(page)
  await expectSafe(page)
})

test("scripts and unsafe markup never run when already in stored data", async ({ page }) => {
  await storeContent(page, unsafe)
  await expectSafe(page)
  await editContent(page)
  await expect(editor(page)).toContainText("Safe text")
  expect(await page.evaluate(() => "ran" in window)).toBe(false)
})

for (const [name, selector] of [
  ["Heading", "h2"],
  ["Bold", "strong"],
  ["Bulleted list", "ul li"],
  ["Numbered list", "ol li"],
  ["Code block", "pre"],
] as const) {
  test(`the ${name} button formats the text, shows when it is active and can be undone`, async ({ page }) => {
    await editContent(page)
    await page.keyboard.type("Some text")
    await page.keyboard.press("ControlOrMeta+A")
    const toggle = page.getByRole("toolbar", { name: "Formatting" }).getByRole("button", { name, exact: true })
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await expect(editor(page).locator(selector)).toHaveText("Some text")
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await expect(editor(page).locator(selector)).toHaveCount(0)
    await toggle.click()
    await saveAndRead(page)
    await expect(shownContent(page).locator(selector)).toHaveText("Some text")
  })
}

test("a pasted heading of any level shows as active and can be turned into text", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, "<h3>Small heading</h3>")
  await button(page, "Heading").click()
  await expect(editor(page).getByRole("heading")).toHaveCount(0)
  await expect(editor(page).locator("p").first()).toHaveText("Small heading")
})

test("long code lines wrap in the editor, and scroll inside their own block when reading", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, `<pre>${"a long line ".repeat(60)}</pre>`)
  expect(await editor(page).locator("pre").evaluate((pre) => pre.scrollWidth <= pre.clientWidth)).toBe(true)
  await saveAndRead(page)
  const code = shownContent(page).locator("pre")
  expect(await code.evaluate((pre) => pre.scrollWidth > pre.clientWidth && pre.clientHeight < 80)).toBe(true)
  expect(await shownContent(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test("Content looks the same on the Study screen as in the editor", async ({ page }) => {
  await editContent(page)
  await paste(page, sampleEmail)
  const look = (place: ReturnType<typeof shownContent>) =>
    place.evaluate((el) =>
      [...el.querySelectorAll("h2, p, pre, ul, ol, a, strong, code")]
        .filter((el) => el.textContent)
        .map((el) => {
          const { fontSize, lineHeight, fontWeight, fontFamily, marginTop, color, backgroundColor } = getComputedStyle(el)
          return [el.tagName, fontSize, lineHeight, fontWeight, fontFamily, marginTop, color, backgroundColor].join(" ")
        })
    )
  const inEditor = await look(editor(page))
  expect(inEditor.length).toBeGreaterThan(10)
  await saveAndRead(page)
  expect(await look(shownContent(page))).toEqual(inEditor)
})

test("leaving asks first when only the Content changed, and not after changing it back", async ({ page }) => {
  await editContent(page)
  await page.keyboard.type("x")
  await button(page, "Cancel").click()
  await expect(warning(page)).toBeVisible()
  await button(page, "Keep editing").click()
  await editor(page).press("Backspace")
  await button(page, "Cancel").click()
  await expect(heading(page)).toHaveText("Settings")
})

test("opening Content that ends in a code block isn't a change", async ({ page }) => {
  await editContent(page)
  await pasteRaw(page, "<p>Run this:</p><pre>npm test</pre>")
  await button(page, "Save Module").click()
  await editContent(page)
  await page.keyboard.press("ArrowDown")
  await button(page, "Cancel").click()
  await expect(heading(page)).toHaveText("Settings")
})

test("a Module without Content offers to add it", async ({ page }) => {
  await inList(page, "Sandcastle").click()
  await button(page, "Add Content").click()
  await expect(heading(page)).toHaveText("Edit Module")
  await expect(title(page)).toHaveValue("Sandcastle")
  await editor(page).click()
  await page.keyboard.type("A lesson")
  await saveAndRead(page, "Sandcastle")
  await expect(shownContent(page)).toContainText("A lesson")
  await expect(button(page, "Add Content")).toHaveCount(0)
})

test("Content that is cleared counts as no Content", async ({ page }) => {
  await storeContent(page, "<p>Old lesson</p>")
  await editContent(page)
  await page.keyboard.press("ControlOrMeta+A")
  await page.keyboard.press("Backspace")
  await saveAndRead(page)
  await expect(page.getByText("No Content yet")).toBeVisible()
})

test("editing Content leaves the Notes and Done mark alone", async ({ page }) => {
  await storeContent(page, "<p>Old lesson</p>")
  await button(page, "Mark as done").click()
  await editContent(page)
  await page.keyboard.type("New ")
  await saveAndRead(page)
  await expect(page.getByText("1 of 1 done", { exact: true })).toBeVisible()
  await expect(notes(page, "Pick your path")).toHaveValue("My notes")
})
