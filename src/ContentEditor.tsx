import type { ChainedCommands, Editor } from "@tiptap/core"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import { Bold, Heading2, List, ListOrdered, SquareCode } from "lucide-react"
import { Toggle } from "@/components/ui/toggle"
import { contentFormats, keepSpaces, tidyEmail } from "./contentFormats"

/** The toolbar's buttons. */
const TOOLS = [
  {
    name: "Heading",
    Icon: Heading2,
    isActive: (editor: Editor) => everyBlockIs(editor, "heading"),
    turnOn: (command: ChainedCommands) => command.setHeading({ level: 2 }),
    turnOff: (command: ChainedCommands) => command.setParagraph(),
  },
  {
    name: "Bold",
    Icon: Bold,
    isActive: (editor: Editor) => editor.isActive("bold"),
    turnOn: (command: ChainedCommands) => command.setBold(),
    turnOff: (command: ChainedCommands) => command.unsetBold(),
  },
  {
    name: "Bulleted list",
    Icon: List,
    isActive: (editor: Editor) => editor.isActive("bulletList"),
    turnOn: (command: ChainedCommands) => command.toggleBulletList(),
    turnOff: (command: ChainedCommands) => command.toggleBulletList(),
  },
  {
    name: "Numbered list",
    Icon: ListOrdered,
    isActive: (editor: Editor) => editor.isActive("orderedList"),
    turnOn: (command: ChainedCommands) => command.toggleOrderedList(),
    turnOff: (command: ChainedCommands) => command.toggleOrderedList(),
  },
  {
    name: "Code block",
    Icon: SquareCode,
    isActive: (editor: Editor) => everyBlockIs(editor, "codeBlock"),
    turnOn: (command: ChainedCommands) => command.setCodeBlock(),
    turnOff: (command: ChainedCommands) => command.setParagraph(),
  },
]

/** The editor's own check fails when the selection covers several list items or a whole quote. */
function everyBlockIs({ state }: Editor, name: string): boolean {
  const names: string[] = []
  state.doc.nodesBetween(state.selection.from, state.selection.to, (node) => {
    if (node.isTextblock) names.push(node.type.name)
  })
  return names.length > 0 && names.every((other) => other === name)
}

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
  const active = useEditorState({ editor, selector: ({ editor }) => TOOLS.map((tool) => tool.isActive(editor)) })

  return (
    <div className="rounded-lg border border-input shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-1 border-b p-1.5">
        {TOOLS.map(({ name, Icon, turnOn, turnOff }, i) => (
          <Toggle
            key={name}
            aria-label={name}
            title={name}
            pressed={active[i]}
            // Keeps the selection in the editor.
            onMouseDown={(event) => event.preventDefault()}
            onPressedChange={(on) => (on ? turnOn : turnOff)(editor.chain().focus()).run()}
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
