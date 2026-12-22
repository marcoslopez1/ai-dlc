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
  return updateModule(tracker, id, { done })
}

export function progress(tracker: Tracker) {
  return { done: tracker.modules.filter((m) => m.done).length, total: tracker.modules.length }
}

/** Undefined only when there are no Modules. */
export function firstModuleToOpen(tracker: Tracker): Module | undefined {
  return tracker.modules.find((m) => !m.done) ?? tracker.modules[0]
}

export function addModule(tracker: Tracker, title: string): Tracker {
  const module: Module = { id: crypto.randomUUID(), title: title.trim(), html: "", notes: "", done: false }
  return { ...tracker, modules: [...tracker.modules, module] }
}

export function editModule(tracker: Tracker, id: string, { title }: { title: string }): Tracker {
  return updateModule(tracker, id, { title: title.trim() })
}

function updateModule(tracker: Tracker, id: string, changes: Partial<Module>): Tracker {
  return { ...tracker, modules: tracker.modules.map((m) => (m.id === id ? { ...m, ...changes } : m)) }
}
