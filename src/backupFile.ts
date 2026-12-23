import { limitContent } from "./contentFormats"
import { readBackup, type ReadBackup, type Tracker } from "./tracker"

/** Downloads a Backup as a file named after the learner's own date. */
export function downloadBackup(backup: Tracker, now: Date): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }))
  const link = document.createElement("a")
  link.href = url
  // Swedish dates are written as 2026-12-31.
  link.download = `course-tracker-backup-${now.toLocaleDateString("sv-SE")}.json`
  link.click()
  // Some browsers start the download a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function readBackupFile(file: File): Promise<ReadBackup> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { state: "not a Backup" }
  }
  return readBackup(text, limitContent)
}
