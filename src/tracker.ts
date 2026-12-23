export type Module = { id: string; title: string; html: string; notes: string; done: boolean }

/** What the learner writes on the edit page. */
export type ModuleText = Pick<Module, "title" | "html">

/** List position is the Course order. */
export type Tracker = { version: 1; modules: Module[]; lastBackupAt: string | null }

const STARTING_TITLES = [
  "Pick your path",
  "Grill with docs",
  "Prototype and handoff",
  "Spec and tickets",
  "Sandcastle",
  "Code review",
  "The full loop",
]

export function startingTracker(): Tracker {
  return {
    version: 1,
    modules: STARTING_TITLES.map((title, i) => ({ id: `start-${i + 1}`, title, html: "", notes: "", done: false })),
    lastBackupAt: null,
  }
}

export function setDone(tracker: Tracker, id: string, done: boolean): Tracker {
  return updateModule(tracker, id, { done })
}

export function setNotes(tracker: Tracker, id: string, notes: string): Tracker {
  return updateModule(tracker, id, { notes })
}

export function progress(tracker: Tracker) {
  return { done: tracker.modules.filter((m) => m.done).length, total: tracker.modules.length }
}

/** Undefined only when there are no Modules. */
export function firstModuleToOpen(tracker: Tracker): Module | undefined {
  return tracker.modules.find((m) => !m.done) ?? tracker.modules[0]
}

export function addModule(tracker: Tracker, { title, html }: ModuleText): Tracker {
  const module: Module = { id: crypto.randomUUID(), title: title.trim(), html, notes: "", done: false }
  return { ...tracker, modules: [...tracker.modules, module] }
}

export function editModule(tracker: Tracker, id: string, { title, html }: ModuleText): Tracker {
  return updateModule(tracker, id, { title: title.trim(), html })
}

function updateModule(tracker: Tracker, id: string, changes: Partial<Module>): Tracker {
  return { ...tracker, modules: tracker.modules.map((m) => (m.id === id ? { ...m, ...changes } : m)) }
}

/** The chosen Module, or the first to open when that one is gone. Undefined only when there are no Modules. */
export function openModule(tracker: Tracker, chosenId: string | undefined): Module | undefined {
  return tracker.modules.find((m) => m.id === chosenId) ?? firstModuleToOpen(tracker)
}

/** Checks data from outside the app completely. Null when any part of it isn't a valid Tracker. */
export function readTracker(data: unknown): Tracker | null {
  if (!isObject(data) || data.version !== 1 || !Array.isArray(data.modules)) return null
  const { modules, lastBackupAt } = data
  if (!modules.every(isModule) || new Set(modules.map((m) => m.id)).size !== modules.length) return null
  if (lastBackupAt !== null && !(typeof lastBackupAt === "string" && !Number.isNaN(Date.parse(lastBackupAt)))) return null
  return { version: 1, modules, lastBackupAt }
}

function isModule(data: unknown): data is Module {
  return (
    isObject(data) &&
    [data.id, data.title, data.html, data.notes].every((text) => typeof text === "string") &&
    typeof data.done === "boolean"
  )
}

function isObject(data: unknown): data is Record<string, unknown> {
  return typeof data === "object" && data !== null
}

/** The Tracker as it goes into the file, and as it stays in the app: its last Backup is this one. */
export function createBackup(tracker: Tracker, now: Date): Tracker {
  return { ...tracker, lastBackupAt: now.toISOString() }
}

export type ReadBackup = { state: "read"; tracker: Tracker } | { state: "not a Backup" } | { state: "unknown version" }

/** Checks a Backup file completely. `limitContent` must make any HTML safe, because anyone can write a file. */
export function readBackup(text: string, limitContent: (html: string) => string): ReadBackup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { state: "not a Backup" }
  }
  if (isObject(data) && typeof data.version === "number" && data.version !== 1 && Array.isArray(data.modules)) {
    return { state: "unknown version" }
  }
  const tracker = readTracker(data)
  // Every Backup has the date it was exported.
  if (!tracker?.lastBackupAt) return { state: "not a Backup" }
  return { state: "read", tracker: { ...tracker, modules: tracker.modules.map((m) => ({ ...m, html: limitContent(m.html) })) } }
}

const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000

/** Without a Backup, that is as soon as there are Notes, Done marks or changed Content. A changed title alone doesn't count. */
export function backupIsOverdue(tracker: Tracker, now: Date): boolean {
  if (tracker.lastBackupAt) return now.getTime() - Date.parse(tracker.lastBackupAt) > TWO_WEEKS
  const originals = new Map(startingTracker().modules.map((m) => [m.id, m.html]))
  return tracker.modules.some((m) => m.notes !== "" || m.done || m.html !== (originals.get(m.id) ?? ""))
}
