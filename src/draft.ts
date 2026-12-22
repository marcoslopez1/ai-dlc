import { addModule, editModule, type Module, type Tracker } from "./tracker"

/** What is being typed on the edit page. `module` is the one being edited, or undefined when adding one. */
export type Draft = { module: Module | undefined; title: string; html: string }

export function startDraft(module?: Module): Draft {
  return { module, title: module?.title ?? "", html: module?.html ?? "" }
}

/** Spaces around the title don't count, because saving drops them. */
export function hasUnsavedChanges(draft: Draft): boolean {
  const saved = startDraft(draft.module)
  return draft.title.trim() !== saved.title || draft.html !== saved.html
}

export function canSave(draft: Draft): boolean {
  return draft.title.trim() !== ""
}

export function applyDraft(tracker: Tracker, { module, title, html }: Draft): Tracker {
  return module ? editModule(tracker, module.id, { title, html }) : addModule(tracker, { title, html })
}
