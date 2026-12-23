import { ArrowLeft, ArrowRight, Check, Plus, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useIsNarrow } from "@/hooks/use-mobile"
import { Content } from "./Content"
import { DoneBadge } from "./DoneBadge"
import { Notes } from "./Notes"
import type { Module } from "./tracker"

type Props = {
  modules: Module[]
  module: Module
  onOpen: (id: string) => void
  onSetDone: (done: boolean) => void
  onSetNotes: (notes: string) => void
  onAddContent: () => void
}

export function Study({ modules, module, onOpen, onSetDone, onSetNotes, onAddContent }: Props) {
  const index = modules.indexOf(module)
  const previous = modules[index - 1]
  const next = modules[index + 1]

  const content = (
      <div className="mx-auto max-w-[720px] px-8 pt-14 pb-16 max-md:px-5 max-md:pt-7 max-md:pb-10">
        <div className="flex min-h-5.5 items-center gap-2 text-sm text-muted-foreground">
          <span>
            Module {index + 1} of {modules.length}
          </span>
          {module.done && <DoneBadge />}
        </div>
        <h1 className="mt-2 mb-7 text-3xl font-semibold tracking-tight text-balance wrap-anywhere">{module.title}</h1>
        {module.html ? (
          <Content html={module.html} />
        ) : (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed px-6 py-12 text-center">
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">No Content yet</h2>
              <p className="text-sm text-muted-foreground">Paste the lesson email when it arrives.</p>
            </div>
            <Button variant="outline" onClick={onAddContent}>
              <Plus /> Add Content
            </Button>
          </div>
        )}
      </div>
  )
  const notes = (className?: string) => <Notes module={module} onChange={onSetNotes} className={className} />

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {/* The key gives each Module its own Notes and fresh scroll areas, so both open at the top. */}
      <ContentAndNotes key={module.id} content={content} notes={notes} title={module.title} />
      <div className="flex items-center justify-between gap-2 border-t px-5 py-3">
        <Button variant="outline" disabled={!previous} onClick={() => previous && onOpen(previous.id)}>
          <ArrowLeft /> <span className="max-md:sr-only">Previous</span>
        </Button>
        <Button variant={module.done ? "ghost" : "default"} onClick={() => onSetDone(!module.done)}>
          {module.done ? <Undo2 /> : <Check />}
          {module.done ? "Mark as not done" : "Mark as done"}
        </Button>
        <Button
          variant={module.done ? "default" : "outline"}
          disabled={!next}
          onClick={() => next && onOpen(next.id)}
        >
          <span className="max-md:sr-only">Next</span> <ArrowRight />
        </Button>
      </div>
    </main>
  )
}

type PanesProps = { title: string; content: React.ReactNode; notes: (className?: string) => React.ReactNode }

/** Side by side, or as two tabs when they don't fit. */
function ContentAndNotes({ title, content, notes }: PanesProps) {
  if (useIsNarrow()) {
    return (
      <Tabs defaultValue="content" className="min-h-0 flex-1 gap-0">
        <TabsList className="mx-5 mt-3 w-auto shrink-0">
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
        </TabsList>
        {/* Both stay on the page, so that they keep their scroll position and undo. */}
        <TabsContent forceMount value="content" className="min-h-0 overflow-y-auto data-[state=inactive]:hidden">
          <article>{content}</article>
        </TabsContent>
        <TabsContent
          forceMount
          value="notes"
          // The Notes themselves take the focus.
          tabIndex={-1}
          className="flex min-h-0 flex-col data-[state=inactive]:hidden"
        >
          {notes("pt-5 md:text-base")}
        </TabsContent>
      </Tabs>
    )
  }
  return (
    <div className="flex min-h-0 flex-1">
      {/* It scrolls, which the keyboard can only do from inside. */}
      <article
        tabIndex={0}
        aria-label={title}
        className="min-w-0 flex-1 overflow-y-auto outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        {content}
      </article>
      <section aria-labelledby="notes-heading" className="flex w-92 shrink-0 flex-col border-l">
        <h2 id="notes-heading" className="px-6 pt-14 pb-2 text-base font-semibold">
          Notes
        </h2>
        {notes()}
      </section>
    </div>
  )
}
