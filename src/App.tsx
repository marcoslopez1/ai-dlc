import { useEffect, useState } from "react"
import { toast } from "sonner"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { CourseSidebar } from "./CourseSidebar"
import { EditModule } from "./EditModule"
import { Settings } from "./Settings"
import { loadTracker, saveTracker } from "./storage"
import { Study } from "./Study"
import { addModule, editModule, firstModuleToOpen, setDone, startingTracker, type Module, type Tracker } from "./tracker"
import { UnsavedChangesDialog } from "./UnsavedChangesDialog"

/** `module` is what is being edited, or undefined when adding one. */
type Screen = { name: "study" } | { name: "settings" } | { name: "edit"; module: Module | undefined; title: string }

export function App() {
  const [tracker, setTracker] = useState(() => loadTracker() ?? startingTracker())
  const [openId, setOpenId] = useState(() => firstModuleToOpen(tracker)?.id)
  const [screen, setScreen] = useState<Screen>({ name: "study" })
  /** Where the learner was going when unsaved changes stopped them. */
  const [blocked, setBlocked] = useState<{ go: () => void }>()

  const unsaved = screen.name === "edit" && screen.title.trim() !== (screen.module?.title ?? "")

  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  const leaveTo = (go: () => void) => (unsaved ? setBlocked({ go }) : go())

  const update = (next: Tracker) => {
    setTracker(next)
    saveTracker(next)
  }

  const openModule = (id: string) => {
    setOpenId(id)
    setScreen({ name: "study" })
  }
  const openSettings = () => setScreen({ name: "settings" })
  const openEdit = (module?: Module) => setScreen({ name: "edit", module, title: module?.title ?? "" })

  const saveModule = (module: Module | undefined, title: string) => {
    const next = module ? editModule(tracker, module.id, { title }) : addModule(tracker, title)
    // Stay on the edit page when saving fails, so the changes aren't lost.
    if (!saveTracker(next)) {
      toast.error("This browser couldn't save the Module")
      return
    }
    setTracker(next)
    toast("Module saved")
    openSettings()
  }

  return (
    <SidebarProvider className="h-svh overflow-hidden" style={{ "--sidebar-width": "272px" } as React.CSSProperties}>
      <CourseSidebar
        tracker={tracker}
        openId={screen.name === "study" ? openId : undefined}
        settingsOpen={screen.name !== "study"}
        onOpen={(id) => leaveTo(() => openModule(id))}
        onOpenSettings={() => leaveTo(openSettings)}
      />
      {screen.name === "study" && openId && (
        <Study
          tracker={tracker}
          openId={openId}
          onOpen={openModule}
          onSetDone={(done) => update(setDone(tracker, openId, done))}
        />
      )}
      {screen.name === "settings" && <Settings tracker={tracker} onAdd={() => openEdit()} onEdit={openEdit} />}
      {screen.name === "edit" && (
        <EditModule
          heading={screen.module ? "Edit Module" : "Add Module"}
          title={screen.title}
          onTitleChange={(title) => setScreen({ ...screen, title })}
          onCancel={() => leaveTo(openSettings)}
          onSave={() => saveModule(screen.module, screen.title)}
        />
      )}
      <UnsavedChangesDialog
        open={!!blocked}
        onKeepEditing={() => setBlocked(undefined)}
        onLeave={() => blocked?.go()}
      />
      <Toaster position="bottom-right" offset={{ right: 20, bottom: 76 }} />
    </SidebarProvider>
  )
}
