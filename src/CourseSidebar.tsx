import { Check, Settings2 } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { progressSummary } from "./progressSummary"
import { progress, type Tracker } from "./tracker"

type Props = {
  tracker: Tracker
  openId: string | undefined
  settingsOpen: boolean
  /** Goes beside the app's name. */
  headerButton: React.ReactNode
  onOpen: (id: string) => void
  onOpenSettings: () => void
}

export function CourseSidebar({
  tracker,
  openId,
  settingsOpen,
  headerButton,
  onOpen,
  onOpenSettings,
}: Props) {
  const { done, total } = progress(tracker)
  const summary = progressSummary(tracker)

  return (
    <Sidebar collapsible="none" className="min-h-0 shrink-0 border-r max-md:w-full max-md:border-r-0">
      <SidebarHeader className="gap-3 px-4 pt-5 pb-3">
        <div className="-my-1.5 flex items-center justify-between">
          <span className="font-semibold">Course Tracker</span>
          {headerButton}
        </div>
        <Progress aria-label="Progress" value={done} max={total || 1} getValueLabel={() => summary} />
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
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-11 gap-3"
              isActive={settingsOpen}
              aria-current={settingsOpen ? "page" : undefined}
              onClick={onOpenSettings}
            >
              <span className="flex w-6 justify-center">
                <Settings2 className="size-4" />
              </span>
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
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
            : "text-muted-foreground group-hover/menu-item:text-foreground"
      )}
    >
      {done ? <Check role="img" aria-label="Done" aria-hidden={false} className="size-3.5" /> : position}
    </span>
  )
}
