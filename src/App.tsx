import { useState } from "react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { CourseSidebar } from "./CourseSidebar"
import { loadTracker, saveTracker } from "./storage"
import { Study } from "./Study"
import { firstModuleToOpen, setDone, startingTracker, type Tracker } from "./tracker"

export function App() {
  const [tracker, setTracker] = useState(() => loadTracker() ?? startingTracker())
  const [openId, setOpenId] = useState(() => firstModuleToOpen(tracker)?.id)

  const update = (next: Tracker) => {
    setTracker(next)
    saveTracker(next)
  }

  return (
    <SidebarProvider className="h-svh overflow-hidden" style={{ "--sidebar-width": "272px" } as React.CSSProperties}>
      <CourseSidebar tracker={tracker} openId={openId} onOpen={setOpenId} />
      {openId && (
        <Study
          tracker={tracker}
          openId={openId}
          onOpen={setOpenId}
          onSetDone={(done) => update(setDone(tracker, openId, done))}
        />
      )}
    </SidebarProvider>
  )
}
