// PROTOTYPE B: no sidebar. Steps across the top, Content and Notes side by side, actions always visible.
import { Progress } from "@/components/ui/progress"
import { Content, doneCount, DoneButton, Marker, Notes, PrevNext, type StudyProps } from "./shared"

export function VariantB(props: StudyProps) {
  const { modules, current, open, update } = props
  const n = doneCount(modules)
  return <div className="flex min-h-svh flex-col lg:h-svh">
    <header className="border-b">
      <div className="flex flex-wrap items-center gap-2 px-5 py-3">
        <span className="mr-auto font-semibold">Course tracker <span className="text-muted-foreground ml-2 text-sm font-normal">{n} of {modules.length} done</span></span>
        <PrevNext {...props} /><DoneButton module={current} update={update} />
      </div>
      <nav aria-label="Modules" className="flex overflow-x-auto px-3">
        {modules.map((m) => <button key={m.id} aria-current={m.id === current.id ? "step" : undefined} onClick={() => open(m.id)}
          className={`focus-visible:ring-ring/50 flex min-w-36 flex-1 items-center gap-2 border-b-2 px-2 py-3 text-left text-sm outline-none focus-visible:ring-[3px] ${m.id === current.id ? "border-foreground font-medium" : "text-muted-foreground hover:text-foreground border-transparent"}`}>
          <Marker module={m} active={m.id === current.id} />{m.title}
        </button>)}
      </nav>
      <Progress value={(n / modules.length) * 100} aria-label="Progress" className="h-0.5 rounded-none" />
    </header>
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <article className="px-6 pt-8 pb-12 lg:overflow-y-auto lg:px-12 lg:pb-28">
        <div className="mx-auto max-w-2xl"><h1 className="mb-6 text-3xl font-semibold tracking-tight">{current.title}</h1><Content module={current} /></div>
      </article>
      <aside className="bg-muted/40 flex flex-col gap-3 border-t p-6 pb-28 lg:border-t-0 lg:border-l">
        <h2 className="font-semibold">Notes</h2>
        <Notes module={current} update={update} className="bg-background min-h-48 flex-1 resize-none" />
      </aside>
    </div>
  </div>
}
