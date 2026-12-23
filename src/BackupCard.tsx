import { Clock, Download, TriangleAlert, Upload } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { readBackupFile } from "./backupFile"
import { backupIsOverdue, type Tracker } from "./tracker"

const PROBLEMS = {
  "not a Backup": "This file is damaged or isn't a complete Course Tracker Backup. Nothing was changed.",
  "unknown version": "This Backup was made by a different version of Course Tracker, so it can't be read. Nothing was changed.",
  "not saved": "The Backup couldn't be saved in this browser. Nothing was changed.",
}

type Props = {
  tracker: Tracker
  onExport: () => void
  /** Returns whether the Backup could be saved. */
  onImport: (backup: Tracker) => boolean
}

export function BackupCard({ tracker, onExport, onImport }: Props) {
  const [warning, setWarning] = useState(false)
  const [problem, setProblem] = useState<keyof typeof PROBLEMS>()
  const fileInput = useRef<HTMLInputElement>(null)

  const showing = useRef(false)
  useEffect(() => {
    showing.current = true
    return () => {
      showing.current = false
    }
  }, [])

  const importFile = async (file: File) => {
    const read = await readBackupFile(file)
    // By now the learner could be editing a Module that the Backup would replace.
    if (!showing.current) {
      toast("Import cancelled because you left Settings")
      return
    }
    if (read.state !== "read") setProblem(read.state)
    else if (!onImport(read.tracker)) setProblem("not saved")
  }

  return (
    <Card asChild>
      <section aria-labelledby="backup-heading">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex flex-1 basis-80 flex-col gap-1.5 text-sm">
              <h2 id="backup-heading" className="text-base font-semibold">
                Backup
              </h2>
              <p className="max-w-[56ch] text-pretty text-muted-foreground">
                Everything is stored in this browser only. Clearing its site data erases your Modules, Notes and Done marks,
                so export a Backup regularly.
              </p>
              <p>{tracker.lastBackupAt ? `Last Backup: ${formatDate(tracker.lastBackupAt)}` : "No Backup yet"}</p>
              {backupIsOverdue(tracker, new Date()) && (
                <p className="flex items-center gap-1.5 font-medium">
                  <Clock aria-hidden className="size-4 shrink-0" />
                  {tracker.lastBackupAt ? "Your last Backup is over two weeks old." : "Export one to keep your work safe."}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={onExport}>
                <Download /> Export Backup
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setProblem(undefined)
                  setWarning(true)
                }}
              >
                <Upload /> Import Backup
              </Button>
            </div>
          </div>
          {problem && (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertDescription>{PROBLEMS[problem]}</AlertDescription>
            </Alert>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="Backup file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              // Otherwise choosing the same file again wouldn't count as a change.
              event.target.value = ""
              if (file) void importFile(file)
            }}
          />
          <AlertDialog open={warning} onOpenChange={setWarning}>
            <AlertDialogContent className="gap-6 rounded-xl bg-popover sm:max-w-[480px]">
              <AlertDialogHeader>
                <AlertDialogTitle>Replace everything with a Backup?</AlertDialogTitle>
                <AlertDialogDescription>
                  Importing replaces every Module here, with its Content, Notes and Done marks. Export a Backup first if you
                  want to keep them.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => fileInput.current?.click()}>Choose Backup file</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </section>
    </Card>
  )
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", { dateStyle: "long" })
}
