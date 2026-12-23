import { limitContent } from "./contentFormats"
import { downloadJson } from "./download"
import { readBackup, type ReadBackup, type Tracker } from "./tracker"

/** Downloads a Backup as a file named after the learner's own date. */
export function downloadBackup(backup: Tracker, now: Date): void {
  // Swedish dates are written as 2026-12-31.
  downloadJson(backup, `course-tracker-backup-${now.toLocaleDateString("sv-SE")}.json`)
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
