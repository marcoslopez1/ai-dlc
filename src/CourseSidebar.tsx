import { Check } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { progress, type Tracker } from "./tracker"

type Props = { tracker: Tracker; openId: string | undefined; onOpen: (id: string) => void }

export function CourseSidebar({ tracker, openId, onOpen }: Props) {
  const { done, total } = progress(tracker)
  const summary = `${done} of ${total} done`

  return (
    <Sidebar collapsible="none" className="shrink-0 border-r">
      <SidebarHeader className="gap-3 px-4 pt-5 pb-3">
        <span className="font-semibold">Course Tracker</span>
        <Progress aria-label="Progress" value={done} max={total} getValueLabel={() => summary} />
        <span className="text-sm text-muted-foreground">{summary}</span>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Modules" className="px-2 py-1">
          <SidebarMenu>
            {tracker.modules.map((module, i) => {
              const open = module.id === openId
              return (
                <SidebarMenuItem key={module.id}>
                  <SidebarMenuButton
                    className="h-11 gap-3"
                    isActive={open}
                    aria-current={open ? "page" : undefined}
                    onClick={() => onOpen(module.id)}
                  >
                    <Marker position={i + 1} done={module.done} open={open} />
                    <span>{module.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
    </Sidebar>
  )
}

function Marker({ position, done, open }: { position: number; done: boolean; open: boolean }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums",
        done
          ? "border-primary bg-primary text-primary-foreground"
          : open
            ? "border-foreground text-foreground"
            : "text-muted-foreground"
      )}
    >
      {done ? <Check role="img" aria-label="Done" aria-hidden={false} className="size-3.5" /> : position}
    </span>
  )
}
