// PROTOTYPE: does a pasted course email keep its formatting?
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, Code, Heading2, Italic, List, ListOrdered, Redo2, SquareCode, Undo2 } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import { messyEmail } from "./data"

const kinds = { Headings: "h1,h2,h3,h4,h5,h6", "List items": "li", Links: "a[href]", "Code blocks": "pre", "Inline code": ":not(pre) > code", "Bold text": "strong,b", Images: "img" } as const
type Counts = Record<keyof typeof kinds, number>
const count = (html: string) => {
  const doc = new DOMParser().parseFromString(html, "text/html")
  return Object.fromEntries(Object.entries(kinds).map(([k, s]) => [k, doc.querySelectorAll(s).length])) as Counts
}
export function PasteEditor({ onUse }: { onUse: (html: string) => void }) {
  const [source, setSource] = useState<string | null>(null)
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } })],
    editorProps: {
      attributes: { class: "content", "aria-label": "Module content" },
      handlePaste: (_v, e) => {
        const html = e.clipboardData?.getData("text/html") ?? ""
        setSource((s) => (s ?? "") + html)
        return false
      },
    },
  })
  const s = useEditorState({ editor, selector: ({ editor: e }) => ({
    html: e.getHTML(), empty: e.isEmpty, bold: e.isActive("bold"), italic: e.isActive("italic"), h2: e.isActive("heading", { level: 2 }),
    ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), code: e.isActive("code"), pre: e.isActive("codeBlock"),
  }) })
  const c = () => editor.chain().focus()
  const tools = [
    ["Heading", Heading2, s.h2, () => c().toggleHeading({ level: 2 }).run()], ["Bold", Bold, s.bold, () => c().toggleBold().run()],
    ["Italic", Italic, s.italic, () => c().toggleItalic().run()], ["Bulleted list", List, s.ul, () => c().toggleBulletList().run()],
    ["Numbered list", ListOrdered, s.ol, () => c().toggleOrderedList().run()], ["Inline code", Code, s.code, () => c().toggleCode().run()],
    ["Code block", SquareCode, s.pre, () => c().toggleCodeBlock().run()],
  ] as const
  const clear = () => { editor.commands.clearContent(); setSource(null) }
  const sample = () => { clear(); setSource(messyEmail); editor.view.pasteHTML(messyEmail) }
  const before = source ? count(source) : null, after = count(s.html)

  return <main className="mx-auto max-w-6xl px-5 pt-10 pb-28">
    <h1 className="text-3xl font-semibold tracking-tight">Paste a lesson email</h1>
    <p className="text-muted-foreground mt-2 max-w-2xl">Select the text of the real email, copy it, click in the box and paste. Then compare what arrived with what was kept. Nothing leaves this page.</p>
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-label="Editor" className="focus-within:border-ring focus-within:ring-ring/50 rounded-xl border focus-within:ring-[3px]">
        <div className="flex flex-wrap gap-1 border-b p-2">
          {tools.map(([label, Icon, on, run]) => <Toggle key={label} size="sm" aria-label={label} title={label} pressed={on} onMouseDown={(e) => e.preventDefault()} onPressedChange={run}><Icon /></Toggle>)}
          <span className="grow" />
          <Button size="icon-sm" variant="ghost" aria-label="Undo" title="Undo" onClick={() => c().undo().run()}><Undo2 /></Button>
          <Button size="icon-sm" variant="ghost" aria-label="Redo" title="Redo" onClick={() => c().redo().run()}><Redo2 /></Button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-5"><EditorContent editor={editor} /></div>
        <div className="flex flex-wrap gap-2 border-t p-3">
          <Button disabled={s.empty} onClick={() => onUse(s.html)}>View in module 1</Button>
          <Button variant="outline" onClick={sample}>Try a messy sample</Button>
          <Button variant="ghost" disabled={s.empty} onClick={clear}>Clear</Button>
        </div>
      </section>
      <section aria-label="Result">
        <Tabs defaultValue="check">
          <TabsList><TabsTrigger value="check">Check</TabsTrigger><TabsTrigger value="saved">Saved HTML</TabsTrigger><TabsTrigger value="raw">Pasted HTML</TabsTrigger></TabsList>
          <TabsContent value="check" className="pt-3">
            {source === null ? <p className="text-muted-foreground text-sm">Paste something to see the comparison.</p>
              : !before ? <p className="text-sm">The clipboard held plain text only, so there was no formatting to keep. Copy from the email itself, not from its plain-text view.</p>
              : <table className="w-full text-sm"><thead><tr className="text-muted-foreground border-b text-left"><th className="py-2 font-medium">Formatting</th><th className="py-2 text-right font-medium">Pasted</th><th className="py-2 text-right font-medium">Kept</th></tr></thead>
                <tbody>{(Object.keys(kinds) as (keyof Counts)[]).map((k) => <tr key={k} className="border-b"><td className="py-2.5">{k}{k === "Images" && before[k] > 0 && <span className="text-muted-foreground"> (left out on purpose)</span>}</td><td className="text-right tabular-nums">{before[k]}</td><td className={`text-right tabular-nums ${after[k] < before[k] && k !== "Images" ? "text-destructive font-semibold" : ""}`}>{after[k]}</td></tr>)}</tbody></table>}
            {before && <p className="text-muted-foreground mt-3 text-sm">Counts only show what was tagged in the email. If a heading looks like plain text on the left, the email styled it without marking it as a heading.</p>}
          </TabsContent>
          {([["saved", s.html], ["raw", source ?? ""]] as const).map(([v, t]) => <TabsContent key={v} value={v} className="pt-3"><pre className="bg-muted max-h-[55vh] overflow-auto rounded-lg p-4 font-mono text-xs break-words whitespace-pre-wrap">{t || "Nothing yet."}</pre></TabsContent>)}
        </Tabs>
      </section>
    </div>
  </main>
}
