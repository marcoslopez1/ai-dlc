import type { Editor } from "@tiptap/core"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import { Bold, Heading2, List, ListOrdered, SquareCode } from "lucide-react"
import { Toggle } from "@/components/ui/toggle"
import { contentFormats, keepSpaces, tidyEmail } from "./contentFormats"

type Props = { html: string; onChange: (html: string) => void; labelledBy: string; describedBy: string }

/** `html` is only the starting Content: after that, the editor holds it. */
export function ContentEditor({ html, onChange, labelledBy, describedBy }: Props) {
  const editor = useEditor({
    extensions: contentFormats,
    content: html,
    parseOptions: keepSpaces,
    editorProps: {
      attributes: {
        class: "content min-h-70 px-6 py-5 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelledBy,
        "aria-describedby": describedBy,
      },
      // What was copied inside the editor is tidy already, and tidying would lose how its ends join up.
      transformPastedHTML: (html) => (html.includes("data-pm-slice") ? html : tidyEmail(html)),
    },
    onUpdate: ({ editor }) => onChange(contentOf(editor)),
  })
  const formats = useEditorState({
    editor,
    selector: ({ editor }) => ({
      heading: editor.isActive("heading"),
      bold: editor.isActive("bold"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      codeBlock: editor.isActive("codeBlock"),
    }),
  })
  const command = () => editor.chain().focus()
  const tools = [
    {
      name: "Heading",
      Icon: Heading2,
      active: formats.heading,
      toggle: () => (formats.heading ? command().setParagraph().run() : command().setHeading({ level: 2 }).run()),
    },
    { name: "Bold", Icon: Bold, active: formats.bold, toggle: () => command().toggleBold().run() },
    { name: "Bulleted list", Icon: List, active: formats.bulletList, toggle: () => command().toggleBulletList().run() },
    {
      name: "Numbered list",
      Icon: ListOrdered,
      active: formats.orderedList,
      toggle: () => command().toggleOrderedList().run(),
    },
    { name: "Code block", Icon: SquareCode, active: formats.codeBlock, toggle: () => command().toggleCodeBlock().run() },
  ]

  return (
    <div className="rounded-lg border border-input shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1 border-b p-1.5">
        {tools.map(({ name, Icon, active, toggle }) => (
          <Toggle
            key={name}
            aria-label={name}
            title={name}
            pressed={active}
            // Keeps the selection in the editor.
            onMouseDown={(event) => event.preventDefault()}
            onPressedChange={toggle}
          >
            <Icon />
          </Toggle>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}

function contentOf(editor: Editor): string {
  if (!editor.getText().trim()) return ""
  // Leaving a code block at the end adds an empty line to type on. It isn't part of the Content.
  return editor.getHTML().replace(/(<p><\/p>)+$/, "")
}
