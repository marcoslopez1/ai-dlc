import { ArrowLeft, ArrowRight, Check, Plus, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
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

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {/* The key gives each Module its own Notes and fresh scroll areas, so both open at the top. */}
      <div key={module.id} className="flex min-h-0 flex-1">
        <article className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[720px] px-8 pt-14 pb-16">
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
        </article>
        <Notes module={module} onChange={onSetNotes} />
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-5 py-3">
        <Button variant="outline" disabled={!previous} onClick={() => previous && onOpen(previous.id)}>
          <ArrowLeft /> Previous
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
          Next <ArrowRight />
        </Button>
      </div>
    </main>
  )
}
