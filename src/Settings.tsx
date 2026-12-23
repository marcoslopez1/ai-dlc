import { BackupCard } from "./BackupCard"
import { CourseCard } from "./CourseCard"
import { ModulesSection, type ModuleActions } from "./ModulesSection"
import type { Tracker } from "./tracker"

type Props = ModuleActions & {
  tracker: Tracker
  /** The Module that the learner comes back from editing, or "new". */
  edited: string | undefined
  onAdd: () => void
  onExportBackup: () => void
  /** Returns whether the Backup could be saved. */
  onImportBackup: (backup: Tracker) => boolean
  onExportCourse: () => void
}

export function Settings({ tracker, edited, onAdd, onExportBackup, onImportBackup, onExportCourse, ...moduleActions }: Props) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-10 px-10 pt-12 pb-16 max-md:px-5 max-md:pt-7 max-md:pb-10">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <ModulesSection tracker={tracker} edited={edited} onAdd={onAdd} {...moduleActions} />
        <BackupCard tracker={tracker} onExport={onExportBackup} onImport={onImportBackup} />
        <CourseCard onExport={onExportCourse} />
      </div>
    </main>
  )
}
