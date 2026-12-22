// PROTOTYPE C: the whole course is one page. The Module opens in place; Content and Notes are tabs.
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useEffect, useRef, useState } from "react"
import { Content, doneCount, DoneButton, Marker, Notes, PrevNext, type StudyProps } from "./shared"

export function VariantC(props: StudyProps) {
  const { modules, current, open, update } = props
  const [expanded, setExpanded] = useState(true)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const t = setTimeout(() => document.getElementById(`step-${current.id}`)?.scrollIntoView({ block: "start" }), 220)
    return () => clearTimeout(t)
  }, [current.id])
  const go = (id: number) => { open(id); setExpanded(true) }
  const n = doneCount(modules)
  return <div className="mx-auto max-w-3xl px-5 pt-12 pb-28">
    <header className="mb-10">
      <p className="text-muted-foreground mb-1 text-sm">Course tracker</p>
      <h1 className="text-4xl font-semibold tracking-tight">{n} of {modules.length} done</h1>
      <div className="mt-5 flex gap-1.5" aria-hidden>{modules.map((m) => <span key={m.id} className={`h-2 flex-1 rounded-full ${m.done ? "bg-primary" : "bg-primary/15"}`} />)}</div>
    </header>
    <Accordion type="single" collapsible value={expanded ? String(current.id) : ""} onValueChange={(v) => (v ? go(Number(v)) : setExpanded(false))}>
      {modules.map((m, i) => <AccordionItem key={m.id} id={`step-${m.id}`} value={String(m.id)} className="relative scroll-mt-4 border-0 pl-10">
        {i < modules.length - 1 && <span className="bg-border absolute top-9 bottom-[-0.75rem] left-3 w-px" />}
        <span className="absolute top-3.5 left-0"><Marker module={m} active={m.id === current.id} /></span>
        <AccordionTrigger className="items-center py-3.5 text-base"><span>{m.title}{m.notes && <span className="text-muted-foreground ml-3 text-sm font-normal">Has notes</span>}</span></AccordionTrigger>
        <AccordionContent>
          <Card className="gap-5 p-5 shadow-none sm:p-6">
            <Tabs defaultValue="content" key={m.id}>
              <TabsList><TabsTrigger value="content">Content</TabsTrigger><TabsTrigger value="notes">Notes</TabsTrigger></TabsList>
              <TabsContent value="content" className="pt-4"><Content module={m} /></TabsContent>
              <TabsContent value="notes" className="pt-4"><Notes module={m} update={update} className="min-h-56" /></TabsContent>
            </Tabs>
            <div className="flex flex-wrap items-center gap-2 border-t pt-5"><DoneButton module={m} update={update} /><span className="grow" /><PrevNext {...props} open={go} /></div>
          </Card>
        </AccordionContent>
      </AccordionItem>)}
    </Accordion>
  </div>
}
