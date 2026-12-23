export type Module = { id: string; title: string; html: string; notes: string; done: boolean }

/** What the learner writes on the edit page. */
export type ModuleText = Pick<Module, "title" | "html">

/** What the course supplies for a Module. It has the same ID as the Module. */
export type Original = Pick<Module, "id" | "title" | "html">

/** What a course file holds, for everyone. List position is the Course order. */
export type Course = { version: 1; modules: Original[] }

/**
 * List position is the Course order. `originals` are the ones this Tracker last got from the course.
 * `earlierOriginals` are those that the course has moved on from, but the learner's Tracker hasn't: of Modules that left
 * the course and are now the learner's own, of Modules that the learner deleted, and of edited Modules corrected since.
 */
export type Tracker = {
  version: 1
  modules: Module[]
  originals: Original[]
  earlierOriginals: Original[]
  lastBackupAt: string | null
}

/** The Originals of every Tracker saved before it kept its own. Never change these, even when the course changes. */
const FIRST_ORIGINALS: Original[] = [
  "Pick your path",
  "Grill with docs",
  "Prototype and handoff",
  "Spec and tickets",
  "Sandcastle",
  "Code review",
  "The full loop",
].map((title, i) => ({ id: `start-${i + 1}`, title, html: "" }))

export function startingTracker(course: Course): Tracker {
  return { version: 1, modules: course.modules.map(startModule), originals: course.modules, earlierOriginals: [], lastBackupAt: null }
}

function startModule(original: Original): Module {
  return { ...original, notes: "", done: false }
}

/** Brings the Tracker up to date with the course, without touching anything that the learner did. */
export function updateFromCourse(tracker: Tracker, course: Course): Tracker {
  const present = new Set(tracker.modules.map((module) => module.id))
  // The later ones win, so these are the last Originals the learner had.
  const had = new Map([...tracker.earlierOriginals, ...tracker.originals].map((original) => [original.id, original]))
  const earlierOriginals = [...had.values()].filter(({ id }) => !present.has(id) && !originalOf(course.modules, id))

  const modules = tracker.modules.flatMap((module) => {
    const last = had.get(module.id)
    if (!last) return [module]
    const latest = originalOf(course.modules, module.id)
    if (isSame(module, last)) {
      if (latest) return [{ ...module, ...latest }]
      const leavesNow = originalOf(tracker.originals, module.id)
      if (leavesNow && module.notes === "" && !module.done) return []
      earlierOriginals.push(last)
    } else {
      // The one that the learner started editing from.
      const first = originalOf(tracker.earlierOriginals, module.id) ?? last
      if (!latest || !isSame(latest, first)) earlierOriginals.push(first)
    }
    return [module]
  })
  course.modules.forEach((original, i) => {
    if (had.has(original.id) || present.has(original.id)) return
    const previous = course.modules[i - 1]
    const position = previous ? modules.findIndex((module) => module.id === previous.id) + 1 : 0
    modules.splice(previous && position === 0 ? modules.length : position, 0, startModule(original))
  })
  return { ...tracker, modules, originals: course.modules, earlierOriginals }
}

function originalOf(originals: Original[], id: string): Original | undefined {
  return originals.find((original) => original.id === id)
}

function isSame(a: ModuleText, b: ModuleText): boolean {
  return a.title === b.title && a.html === b.html
}

/** Undefined when the Module is the same as its Original, or doesn't have one. */
export function originalToRestore(tracker: Tracker, id: string): Original | undefined {
  const module = tracker.modules.find((m) => m.id === id)
  const original = originalOf(tracker.originals, id)
  return module && original && !isSame(module, original) ? original : undefined
}

/** The course as the owner has it, for everyone. Nothing personal goes in. */
export function createCourse(tracker: Tracker): Course {
  return { version: 1, modules: tracker.modules.map(({ id, title, html }) => ({ id, title, html })) }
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

export function addModule(tracker: Tracker, text: ModuleText): Tracker {
  return { ...tracker, modules: [...tracker.modules, newModule(text)] }
}

export function editModule(tracker: Tracker, id: string, { title, html }: ModuleText): Tracker {
  return updateModule(tracker, id, { title: title.trim(), html })
}

export type Direction = "up" | "down"

/** Changes nothing at the ends. */
export function moveModule(tracker: Tracker, id: string, direction: Direction): Tracker {
  const from = tracker.modules.findIndex((m) => m.id === id)
  const to = direction === "up" ? from - 1 : from + 1
  const module = tracker.modules[from]
  if (!module || !tracker.modules[to]) return tracker
  return { ...tracker, modules: tracker.modules.toSpliced(from, 1).toSpliced(to, 0, module) }
}

export function duplicateModule(tracker: Tracker, id: string): Tracker {
  const modules = tracker.modules.flatMap((module) =>
    module.id === id ? [module, newModule({ title: `${module.title} (copy)`, html: module.html })] : [module]
  )
  return { ...tracker, modules }
}

/** Its Original stays in the Tracker, which is how a course update knows not to bring the Module back. */
export function deleteModule(tracker: Tracker, id: string): Tracker {
  return { ...tracker, modules: tracker.modules.filter((m) => m.id !== id) }
}

export function hasOriginal(tracker: Tracker, id: string): boolean {
  return !!originalOf(tracker.originals, id)
}

function newModule({ title, html }: ModuleText): Module {
  return startModule({ id: crypto.randomUUID(), title: title.trim(), html })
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
  if (!isObject(data) || data.version !== 1) return null
  const { modules, originals = FIRST_ORIGINALS, earlierOriginals = [], lastBackupAt } = data
  if (!isListOf(modules, isModule)) return null
  if (!isListOf(originals, isOriginal) || !isListOf(earlierOriginals, isOriginal)) return null
  if (lastBackupAt !== null && !(typeof lastBackupAt === "string" && !Number.isNaN(Date.parse(lastBackupAt)))) return null
  return { version: 1, modules, originals, earlierOriginals, lastBackupAt }
}

/** Checks a course file completely. Null when any part of it isn't valid. `limitContent` must make any HTML safe. */
export function readCourse(data: unknown, limitContent: (html: string) => string): Course | null {
  if (!isObject(data) || data.version !== 1 || !isListOf(data.modules, isOriginal)) return null
  // Saving a Module trims its title too, so a restored one is the same as its Original.
  const modules = data.modules.map(({ id, title, html }) => ({ id, title: title.trim(), html: limitContent(html) }))
  return modules.every((m) => m.title) ? { version: 1, modules } : null
}

function isListOf<T extends { id: string }>(data: unknown, isItem: (item: unknown) => item is T): data is T[] {
  return Array.isArray(data) && data.every(isItem) && new Set(data.map((item) => item.id)).size === data.length
}

function isOriginal(data: unknown): data is Original {
  return isObject(data) && [data.id, data.title, data.html].every((text) => typeof text === "string")
}

function isModule(data: unknown): data is Module {
  return isOriginal(data) && "notes" in data && typeof data.notes === "string" && "done" in data && typeof data.done === "boolean"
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
  const limit = <T extends Original>(item: T): T => ({ ...item, html: limitContent(item.html) })
  // The Originals too, or a Module that the learner left alone could look edited.
  return {
    state: "read",
    tracker: {
      ...tracker,
      modules: tracker.modules.map(limit),
      originals: tracker.originals.map(limit),
      earlierOriginals: tracker.earlierOriginals.map(limit),
    },
  }
}

const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000

/** Without a Backup, that is as soon as there are Notes, Done marks or changed Content. A changed title alone doesn't count. */
export function backupIsOverdue(tracker: Tracker, now: Date): boolean {
  if (tracker.lastBackupAt) return now.getTime() - Date.parse(tracker.lastBackupAt) > TWO_WEEKS
  const originals = [...tracker.originals, ...tracker.earlierOriginals]
  return tracker.modules.some((module) => {
    const supplied = originals.filter((original) => original.id === module.id).map((original) => original.html)
    // A Module that the learner added starts without Content.
    const unchanged = supplied.length > 0 ? supplied : [""]
    return module.notes !== "" || module.done || !unchanged.includes(module.html)
  })
}
