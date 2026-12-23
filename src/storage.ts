import { readTracker, type Tracker } from "./tracker"

const KEY = "course-tracker"
const UNREADABLE_KEY = "course-tracker-unreadable"
// index.html reads this one too.
const THEME_KEY = "course-tracker-theme"

export type Theme = "light" | "dark"

/** `kept` says whether the unreadable original was set aside, safe from the next save. */
export type Loaded = { state: "loaded"; tracker: Tracker } | { state: "nothing" } | { state: "unreadable"; kept: boolean }

export function loadTracker(): Loaded {
  let stored: string | null
  try {
    stored = localStorage.getItem(KEY)
  } catch {
    return { state: "nothing" }
  }
  if (stored === null) return { state: "nothing" }
  const tracker = readTracker(parse(stored))
  return tracker ? { state: "loaded", tracker } : { state: "unreadable", kept: write(UNREADABLE_KEY, stored) }
}

/** False when the browser couldn't save. */
export function saveTracker(tracker: Tracker): boolean {
  return write(KEY, JSON.stringify(tracker))
}

/** Undefined until the learner has chosen a theme. */
export function loadTheme(): Theme | undefined {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === "light" || stored === "dark" ? stored : undefined
  } catch {
    return undefined
  }
}

export function saveTheme(theme: Theme): void {
  write(THEME_KEY, theme)
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}
