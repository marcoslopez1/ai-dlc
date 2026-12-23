import { X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { useIsMobile } from "@/hooks/use-mobile"
import { downloadBackup } from "./backupFile"
import { downloadCourse } from "./courseFile"
import { CourseSidebar } from "./CourseSidebar"
import { applyDraft, hasUnsavedChanges, startDraft, type Draft } from "./draft"
import { EditModule } from "./EditModule"
import { NoModules } from "./NoModules"
import { PhoneBar, PhoneMenu } from "./PhoneMenu"
import { progressSummary } from "./progressSummary"
import { Settings } from "./Settings"
import { StorageAlerts } from "./StorageAlerts"
import { Study } from "./Study"
import { ThemeButton } from "./ThemeButton"
import {
  createBackup,
  createCourse,
  deleteModule,
  duplicateModule,
  moveModule,
  openModule,
  originalToRestore,
  setDone,
  setNotes,
  type Course,
  type Module,
  type Tracker,
} from "./tracker"
import { UnsavedChangesDialog } from "./UnsavedChangesDialog"
import { useTheme } from "./useTheme"
import { useTracker } from "./useTracker"

type Screen = { name: "study" } | { name: "settings"; edited?: string } | { name: "edit"; draft: Draft }

export function App({ course }: { course: Course }) {
  const { tracker, loaded, saveFailed, change, changeIfSaved, replaceIfSaved } = useTracker(course)
  const { theme, switchTheme } = useTheme()
  const [chosenId, setChosenId] = useState<string>()
  const [screen, setScreen] = useState<Screen>({ name: "study" })
  /** Where the learner was going when unsaved changes stopped them. */
  const [blocked, setBlocked] = useState<{ go: () => void }>()
  /** Set while the dialog closes, because it holds the focus until then. */
  const leaving = useRef<() => void>(undefined)

  const isMobile = useIsMobile()
  const [menuOpen, setMenuOpen] = useState(false)
  // Otherwise turning a phone on its side and back would open the menu again.
  if (menuOpen && !isMobile) setMenuOpen(false)

  const open = openModule(tracker, chosenId)
  // Stay on a Module the app chose, so that marking it Done doesn't move on to the next one.
  if (open?.id !== chosenId) setChosenId(open?.id)

  const unsaved = screen.name === "edit" && hasUnsavedChanges(screen.draft)

  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  const leaveTo = (go: () => void) => (unsaved ? setBlocked({ go }) : go())

  const study = (id: string) => {
    setMenuOpen(false)
    setChosenId(id)
    setScreen({ name: "study" })
  }
  const openSettings = () => {
    setMenuOpen(false)
    setScreen({ name: "settings" })
  }
  const backToSettings = (draft: Draft) => setScreen({ name: "settings", edited: draft.module?.id ?? "new" })
  const edit = (module?: Module) => setScreen({ name: "edit", draft: startDraft(module) })
  const changeDraft = (changes: Partial<Draft>) =>
    setScreen((now) => (now.name === "edit" ? { ...now, draft: { ...now.draft, ...changes } } : now))

  const saveDraft = (draft: Draft) => {
    // Stay on the edit page when saving fails, so the changes aren't lost.
    if (!changeIfSaved((tracker) => applyDraft(tracker, draft))) return
    toast("Module saved")
    backToSettings(draft)
  }

  const exportBackup = () => {
    const now = new Date()
    downloadBackup(
      change((tracker) => createBackup(tracker, now)),
      now
    )
    toast("Backup exported")
  }
  const exportCourse = () => {
    downloadCourse(createCourse(tracker))
    toast("Course exported")
  }
  const importBackup = (backup: Tracker) => {
    const saved = replaceIfSaved(backup)
    if (saved) toast("Backup imported")
    return saved
  }

  const themeButton = <ThemeButton theme={theme} onSwitch={switchTheme} className="md:-mr-2" />
  const sidebar = (
    <CourseSidebar
      tracker={tracker}
      openId={screen.name === "study" ? open?.id : undefined}
      settingsOpen={screen.name !== "study"}
      headerButton={
        isMobile ? (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2"
            aria-label="Close menu"
            title="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </Button>
        ) : (
          themeButton
        )
      }
      onOpen={(id) => leaveTo(() => study(id))}
      onOpenSettings={() => leaveTo(openSettings)}
    />
  )

  return (
    <SidebarProvider className="h-svh overflow-hidden" style={{ "--sidebar-width": "272px" } as React.CSSProperties}>
      {isMobile ? (
        <PhoneMenu open={menuOpen} onClose={() => setMenuOpen(false)}>
          {sidebar}
        </PhoneMenu>
      ) : (
        sidebar
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {isMobile && (
          <PhoneBar summary={progressSummary(tracker)} onOpenMenu={() => setMenuOpen(true)}>
            {themeButton}
          </PhoneBar>
        )}
        <StorageAlerts loaded={loaded} saveFailed={saveFailed} />
        {screen.name === "study" &&
          (open ? (
            <Study
              modules={tracker.modules}
              module={open}
              onOpen={study}
              onSetDone={(done) => change((tracker) => setDone(tracker, open.id, done))}
              onSetNotes={(notes) => change((tracker) => setNotes(tracker, open.id, notes))}
              onAddContent={() => edit(open)}
            />
          ) : (
            <NoModules onAdd={() => edit()} />
          ))}
        {screen.name === "settings" && (
          <Settings
            tracker={tracker}
            edited={screen.edited}
            onAdd={() => edit()}
            onEdit={edit}
            onMove={(module, direction) => change((tracker) => moveModule(tracker, module.id, direction))}
            onDuplicate={(module) => {
              change((tracker) => duplicateModule(tracker, module.id))
              toast(`Duplicated ${module.title}`)
            }}
            onDelete={(module) => {
              change((tracker) => deleteModule(tracker, module.id))
              toast(`Deleted ${module.title}`)
            }}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
            onExportCourse={exportCourse}
          />
        )}
        {screen.name === "edit" && (
          <EditModule
            draft={screen.draft}
            original={screen.draft.module && originalToRestore(tracker, screen.draft.module.id)}
            onChange={changeDraft}
            onCancel={() => leaveTo(() => backToSettings(screen.draft))}
            onSave={() => saveDraft(screen.draft)}
          />
        )}
      </div>
      <UnsavedChangesDialog
        open={!!blocked}
        onKeepEditing={() => {
          setBlocked(undefined)
          setMenuOpen(false)
        }}
        onLeave={() => {
          leaving.current = blocked?.go
        }}
        onClosed={() => {
          leaving.current?.()
          leaving.current = undefined
        }}
      />
      <Toaster theme={theme} position="bottom-right" offset={{ right: 20, bottom: 76 }} mobileOffset={{ bottom: 84 }} />
    </SidebarProvider>
  )
}
