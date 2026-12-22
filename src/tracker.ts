export type Module = { id: string; title: string; html: string; notes: string; done: boolean }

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
  return { ...tracker, modules: tracker.modules.map((m) => (m.id === id ? { ...m, done } : m)) }
}

export function progress(tracker: Tracker) {
  return { done: tracker.modules.filter((m) => m.done).length, total: tracker.modules.length }
}

/** Undefined only when there are no Modules. */
export function firstModuleToOpen(tracker: Tracker): Module | undefined {
  return tracker.modules.find((m) => !m.done) ?? tracker.modules[0]
}
