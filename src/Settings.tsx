import { Pencil, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { BackupCard } from "./BackupCard"
import { CourseCard } from "./CourseCard"
import { DoneBadge } from "./DoneBadge"
import type { Module, Tracker } from "./tracker"

type Props = {
  tracker: Tracker
  onAdd: () => void
  onEdit: (module: Module) => void
  onExportBackup: () => void
  /** Returns whether the Backup could be saved. */
  onImportBackup: (backup: Tracker) => boolean
  onExportCourse: () => void
}

export function Settings({ tracker, onAdd, onEdit, onExportBackup, onImportBackup, onExportCourse }: Props) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-10 px-10 pt-12 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 id="modules-heading" className="text-lg font-semibold">
                Modules
              </h2>
              <p className="text-sm text-muted-foreground">Listed in Course order, which Previous and Next follow.</p>
            </div>
            <Button onClick={onAdd}>
              <Plus /> Add Module
            </Button>
          </div>
          <div className="overflow-hidden rounded-lg border">
            <Table aria-labelledby="modules-heading" className="[&_:is(td,th)]:px-3">
              <TableHeader className="[&_th]:text-muted-foreground">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Order</TableHead>
                  <TableHead className="w-1/2">Module</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Done</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tracker.modules.map((module, i) => (
                  <TableRow key={module.id}>
                    <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                    <TableCell className="font-medium wrap-anywhere whitespace-normal">{module.title}</TableCell>
                    <TableCell>
                      {module.html ? "Added" : <span className="text-muted-foreground">Empty</span>}
                    </TableCell>
                    <TableCell>
                      {module.done ? (
                        <DoneBadge />
                      ) : (
                        <span className="text-muted-foreground">Not done</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="-ml-2.5"
                        aria-label={`Edit ${module.title}`}
                        title="Edit"
                        onClick={() => onEdit(module)}
                      >
                        <Pencil />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
        <BackupCard tracker={tracker} onExport={onExportBackup} onImport={onImportBackup} />
        <CourseCard onExport={onExportCourse} />
      </div>
    </main>
  )
}
