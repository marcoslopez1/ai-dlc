import { generateHTML, generateJSON } from "@tiptap/core"
import Heading from "@tiptap/extension-heading"
import Link from "@tiptap/extension-link"
import StarterKit from "@tiptap/starter-kit"

const LINK_PROTOCOLS = ["http:", "https:", "mailto:"]

function isWebOrEmailLink(url: string): boolean {
  // Relative links have no protocol of their own, so they aren't valid here.
  return URL.canParse(url) && LINK_PROTOCOLS.includes(new URL(url).protocol)
}

/** The formats that Content can hold. Everything else is dropped, wherever the Content comes from. */
export const contentFormats = [
  StarterKit.configure({ heading: false, link: false, strike: false, underline: false, trailingNode: false }),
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

/** Limits HTML from anywhere to the formats above, so that it is safe to show. */
export function cleanContent(html: string): string {
  return generateHTML(generateJSON(html, contentFormats), contentFormats)
}

/** Prepares an email for pasting: whole code blocks, and none of the blank space of its layout. */
export function tidyEmail(html: string): string {
  const email = new DOMParser().parseFromString(html, "text/html")
  for (const pre of email.querySelectorAll("pre")) keepLines(pre)

  const content = new DOMParser().parseFromString(cleanContent(email.body.innerHTML), "text/html")
  for (const element of content.body.querySelectorAll("*:not(br, hr)")) {
    if (!element.textContent.trim()) element.remove()
  }
  return content.body.innerHTML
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
