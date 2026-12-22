import type { Tracker } from "./tracker"

const KEY = "course-tracker"

/** Null when nothing readable is stored. */
export function loadTracker(): Tracker | null {
  try {
    const stored = localStorage.getItem(KEY)
    return stored ? (JSON.parse(stored) as Tracker) : null
  } catch {
    return null
  }
}

/** False when the browser couldn't save. */
export function saveTracker(tracker: Tracker): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(tracker))
    return true
  } catch {
    return false
  }
}
