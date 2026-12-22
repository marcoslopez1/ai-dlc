import { ArrowLeft, ArrowRight, Check, Undo2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Tracker } from "./tracker"

type Props = {
  tracker: Tracker
  openId: string
  onOpen: (id: string) => void
  onSetDone: (done: boolean) => void
}

export function Study({ tracker, openId, onOpen, onSetDone }: Props) {
  const { modules } = tracker
  const index = modules.findIndex((m) => m.id === openId)
  const module = modules[index]
  if (!module) return null
  const previous = modules[index - 1]
  const next = modules[index + 1]

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      {/* The key gives each Module a fresh scroll area, so it opens at the top. */}
      <article key={module.id} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-8 pt-14 pb-16">
          <div className="flex min-h-5.5 items-center gap-2 text-sm text-muted-foreground">
            <span>
              Module {index + 1} of {modules.length}
            </span>
            {module.done && (
              <Badge variant="secondary">
                <Check /> Done
              </Badge>
            )}
          </div>
          <h1 className="mt-2 mb-7 text-3xl font-semibold tracking-tight text-balance wrap-anywhere">{module.title}</h1>
          {!module.html && (
            <div className="rounded-lg border border-dashed px-6 py-12 text-center">
              <h2 className="font-semibold">No Content yet</h2>
            </div>
          )}
        </div>
      </article>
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
