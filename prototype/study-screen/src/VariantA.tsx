// PROTOTYPE A: list on the left, one long reading page, Notes underneath.
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { Content, doneCount, DoneButton, Marker, Notes, PrevNext, type StudyProps } from "./shared"

function ModuleList({ modules, current, open }: StudyProps) {
  const { setOpenMobile } = useSidebar()
  return <SidebarMenu>
    {modules.map((m) => <SidebarMenuItem key={m.id}>
      <SidebarMenuButton size="lg" isActive={m.id === current.id} onClick={() => { open(m.id); setOpenMobile(false) }}>
        <Marker module={m} active={m.id === current.id} /><span>{m.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>)}
  </SidebarMenu>
}
export function VariantA(props: StudyProps) {
  const { modules, current, update } = props
  const n = doneCount(modules)
  return <SidebarProvider>
    <Sidebar>
      <SidebarHeader className="gap-3 p-4">
        <span className="font-semibold">Course tracker</span>
        <Progress value={(n / modules.length) * 100} aria-label="Progress" />
        <span className="text-muted-foreground text-sm">{n} of {modules.length} done</span>
      </SidebarHeader>
      <SidebarContent><SidebarGroup><SidebarGroupContent><ModuleList {...props} /></SidebarGroupContent></SidebarGroup></SidebarContent>
    </Sidebar>
    <SidebarInset className="min-w-0">
      <header className="bg-background sticky top-0 z-10 flex h-14 items-center gap-3 border-b px-4">
        <SidebarTrigger /><span className="text-muted-foreground text-sm">Module {current.id} of {modules.length}</span>
        {current.done && <Badge variant="secondary">Done</Badge>}
      </header>
      <article className="mx-auto w-full max-w-2xl px-5 pt-10 pb-28">
        <h1 className="mb-6 text-3xl font-semibold tracking-tight">{current.title}</h1>
        <Content module={current} />
        <Separator className="my-10" />
        <h2 className="mb-3 text-lg font-semibold">Notes</h2>
        <Notes module={current} update={update} className="min-h-32" />
        <div className="mt-8 flex flex-wrap items-center gap-2"><DoneButton module={current} update={update} /><span className="grow" /><PrevNext {...props} /></div>
      </article>
    </SidebarInset>
  </SidebarProvider>
}
