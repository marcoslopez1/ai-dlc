// PROTOTYPE. Only small pieces are shared; each layout owns its own structure.
import { ArrowLeft, ArrowRight, Check, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Module } from "./data"

export type StudyProps = {
  modules: Module[]
  current: Module
  open: (id: number) => void
  update: (id: number, patch: Partial<Module>) => void
}
export const doneCount = (m: Module[]) => m.filter((x) => x.done).length

export function Content({ module }: { module: Module }) {
  if (!module.html)
    return <p className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">No content yet. Paste the lesson email in Settings when it arrives.</p>
  return <div className="content" dangerouslySetInnerHTML={{ __html: module.html }} />
}
export function Notes({ module, update, className }: Pick<StudyProps, "update"> & { module: Module; className?: string }) {
  return <Textarea id={`notes-${module.id}`} aria-label={`Notes for ${module.title}`} placeholder="What did you try? What worked?" className={className} value={module.notes} onChange={(e) => update(module.id, { notes: e.target.value })} />
}
export function DoneButton({ module, update }: Pick<StudyProps, "update"> & { module: Module }) {
  return module.done
    ? <Button variant="outline" onClick={() => update(module.id, { done: false })}><Undo2 /> Mark as not done</Button>
    : <Button onClick={() => update(module.id, { done: true })}><Check /> Mark as done</Button>
}
export function PrevNext({ modules, current, open }: StudyProps) {
  const i = modules.findIndex((m) => m.id === current.id)
  return <>
    <Button variant="outline" disabled={i === 0} onClick={() => open(modules[i - 1].id)}><ArrowLeft /> Previous</Button>
    <Button variant={current.done ? "default" : "outline"} disabled={i === modules.length - 1} onClick={() => open(modules[i + 1].id)}>Next <ArrowRight /></Button>
  </>
}
export function Marker({ module, active }: { module: Module; active?: boolean }) {
  return <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums ${module.done ? "bg-primary text-primary-foreground border-primary" : active ? "border-foreground" : "text-muted-foreground"}`}>
    {module.done ? <Check className="size-3.5" aria-label="Done" /> : module.id}
  </span>
}
