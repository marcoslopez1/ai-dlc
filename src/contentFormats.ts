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
  ListItem.extend({ content: "block+" }),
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

/** Limits HTML from anywhere to the formats above, so that it is safe to show. */
export function cleanContent(html: string, options?: ParseOptions): string {
  const content = SchemaParser.fromSchema(schema).parse(parseHtml(html), options)
  return generateHTML(content.toJSON(), contentFormats)
}

/** Prepares an email for pasting: its layout becomes plain blocks, without the blank space, and code blocks stay whole. */
export function tidyEmail(html: string): string {
  const email = parseHtml(html)
  // Otherwise the text of neighbouring cells would run together.
  for (const layout of email.querySelectorAll("table, thead, tbody, tfoot, tr, td, th, caption, center, span")) {
    if (layout instanceof HTMLSpanElement && layout.style.display !== "block") continue
    const block = document.createElement("div")
    block.append(...layout.childNodes)
    layout.replaceWith(block)
  }
  for (const pre of email.querySelectorAll("pre")) keepLines(pre)

  const content = parseHtml(cleanContent(email.innerHTML))
  for (const block of content.querySelectorAll("p, h2, h3, h4, ul, ol, li, blockquote, pre")) {
    if (!block.textContent.trim()) block.remove()
  }
  return content.innerHTML
}

/** Nothing in the HTML runs or loads while it is only parsed. */
function parseHtml(html: string): HTMLElement {
  return new DOMParser().parseFromString(html, "text/html").body
}

/** Emails often put each line of code in its own element, which would split the block. */
function keepLines(pre: HTMLPreElement) {
  for (const br of pre.querySelectorAll("br")) br.replaceWith("\n")
  for (const line of pre.querySelectorAll("div, p, li, tr")) {
    const next = line.nextSibling
    const ended = line.textContent.endsWith("\n") || (next instanceof Text && next.data.startsWith("\n"))
    if (!ended) line.after("\n")
  }
  pre.textContent = pre.textContent.replace(/\n$/, "")
}
