import { generateHTML, getSchema } from "@tiptap/core"
import Code from "@tiptap/extension-code"
import Heading from "@tiptap/extension-heading"
import Link from "@tiptap/extension-link"
import { ListItem } from "@tiptap/extension-list"
import { DOMParser as SchemaParser, type ParseOptions } from "@tiptap/pm/model"
import StarterKit from "@tiptap/starter-kit"

const LINK_PROTOCOLS = ["http:", "https:", "mailto:"]

function isWebOrEmailLink(url: string): boolean {
  // Relative links have no protocol of their own, so they aren't valid here.
  return URL.canParse(url) && LINK_PROTOCOLS.includes(new URL(url).protocol)
}

/** The formats that Content can hold. Everything else is dropped, wherever the Content comes from. */
export const contentFormats = [
  StarterKit.configure({
    code: false,
    heading: false,
    link: false,
    listItem: false,
    strike: false,
    trailingNode: false,
    underline: false,
  }),
  // Inline code can also be a link or bold.
  Code.extend({ excludes: "" }),
  // An item can start with a code block or a heading.
  // Tab and Shift+Tab move the focus as everywhere else, or the keyboard couldn't leave a list without changing it.
  ListItem.extend({
    content: "block+",
    addKeyboardShortcuts() {
      const { Tab, "Shift-Tab": shiftTab, ...others } = this.parent?.() ?? {}
      return others
    },
  }),
  // The Module's title is the page's only first-level heading.
  Heading.configure({ levels: [2, 3, 4] }).extend({
    parseHTML: () => [
      { tag: "h1", attrs: { level: 2 } },
      { tag: "h2", attrs: { level: 2 } },
      { tag: "h3", attrs: { level: 3 } },
      { tag: "h4, h5, h6", attrs: { level: 4 } },
    ],
  }),
  Link.configure({
    openOnClick: false,
    HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
    isAllowedUri: isWebOrEmailLink,
  }).extend({
    // Only the address: an email's own class or target could restyle the app or open in the same tab.
    addAttributes: () => ({ href: { default: null } }),
  }),
]

const schema = getSchema(contentFormats)

/** Keeps every space: for Content made in the editor, where each one was typed. */
export const keepSpaces: ParseOptions = { preserveWhitespace: true }

/** Limits Content to the formats above, so that it is safe to keep. Content without any text is empty, as in the editor. */
export function limitContent(html: string): string {
  const content = keepFormats(parseHtml(html), keepSpaces)
  return content.textContent.trim() ? withoutBlankEnd(content.innerHTML) : ""
}

/** The editor adds an empty line to type on after a code block. It isn't part of the Content. */
export function withoutBlankEnd(html: string): string {
  return html.replace(/(<p><\/p>)+$/, "")
}

/** Limits Content to the formats above, so that it is safe to show, with its blank lines as tall as in the editor. */
export function contentToShow(html: string): string {
  const content = keepFormats(parseHtml(html), keepSpaces)
  for (const block of content.querySelectorAll("p, h2, h3, h4, pre > code")) {
    const last = block.lastChild
    // The browser doesn't show a line break at the very end, unless another one follows.
    const endsInBreak = last instanceof HTMLBRElement || (block.matches("code") && block.textContent.endsWith("\n"))
    if (!last || endsInBreak) block.append(document.createElement("br"))
  }
  // Long lines scroll sideways, which the keyboard can only do from inside.
  for (const pre of content.querySelectorAll("pre")) {
    pre.tabIndex = 0
    pre.setAttribute("role", "group")
    pre.setAttribute("aria-label", "Code")
  }
  return content.innerHTML
}

/** Prepares an email for pasting: its layout becomes plain blocks, without the blank space, and code blocks stay whole. */
export function tidyEmail(html: string): string {
  const email = parseHtml(html)
  for (const element of email.querySelectorAll<HTMLElement>("[style]")) {
    if (element.style.display === "none") element.remove()
  }
  separateBlocks(email)
  for (const pre of email.querySelectorAll("pre")) keepLines(pre)

  const content = keepFormats(email)
  for (const block of content.querySelectorAll("p, h2, h3, h4, ul, ol, li, blockquote, pre")) {
    if (isBlank(block.textContent)) block.remove()
  }
  return content.innerHTML
}

function keepFormats(html: HTMLElement, options?: ParseOptions): HTMLElement {
  const content = SchemaParser.fromSchema(schema).parse(html, options)
  return parseHtml(generateHTML(content.toJSON(), contentFormats))
}

/** Nothing in the HTML runs or loads while it is only parsed. */
function parseHtml(html: string): HTMLElement {
  return new DOMParser().parseFromString(html, "text/html").body
}

/** Emails pad their hidden parts with characters that have no width. */
function isBlank(text: string): boolean {
  return /^[\s\u00ad\u034f\u200b-\u200f\u2060]*$/.test(text)
}

/** Puts everything that an email shows on a line of its own in a block, or it would run together with its neighbours. */
function separateBlocks(email: HTMLElement) {
  for (const layout of email.querySelectorAll<HTMLElement>("table, thead, tbody, tfoot, tr, td, th, caption, center")) {
    const block = replaceTag(layout, "div")
    if (layout.matches("th")) block.style.fontWeight ||= "bold"
  }
  for (const inline of email.querySelectorAll<HTMLElement>("a, b, code, em, font, i, span, strong")) {
    if (!/^(block|flex|grid|table|list-item)/.test(inline.style.display)) continue
    if (inline.matches("code") && !inline.closest("pre")) {
      replaceTag(inline, "pre")
    } else {
      const block = document.createElement("div")
      inline.replaceWith(block)
      block.append(inline)
    }
  }
}

/** Keeps the style, because it can hold formatting such as bold. */
function replaceTag(element: HTMLElement, tag: "div" | "pre"): HTMLElement {
  const replacement = document.createElement(tag)
  replacement.style.cssText = element.style.cssText
  replacement.append(...element.childNodes)
  element.replaceWith(replacement)
  return replacement
}

/** Emails often put each line of code in its own element, which would split the block. */
function keepLines(pre: HTMLPreElement) {
  for (const br of pre.querySelectorAll("br")) br.replaceWith("\n")
  for (const line of pre.querySelectorAll("div, p, li")) {
    const next = line.nextSibling
    const ended = line.textContent.endsWith("\n") || (next instanceof Text && next.data.startsWith("\n"))
    if (!ended) line.after("\n")
  }
  pre.textContent = pre.textContent.replace(/\n$/, "")
}
