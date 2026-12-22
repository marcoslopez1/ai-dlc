import { addModule, editModule, type Module, type Tracker } from "./tracker"

/** What is being typed on the edit page. `module` is the one being edited, or undefined when adding one. */
export type Draft = { module: Module | undefined; title: string }

export function startDraft(module?: Module): Draft {
  return { module, title: module?.title ?? "" }
}

/** Spaces around the title don't count, because saving drops them. */
export function hasUnsavedChanges(draft: Draft): boolean {
  return draft.title.trim() !== (draft.module?.title ?? "")
}

export function canSave(draft: Draft): boolean {
  return draft.title.trim() !== ""
}

export function applyDraft(tracker: Tracker, { module, title }: Draft): Tracker {
  return module ? editModule(tracker, module.id, { title }) : addModule(tracker, title)
}
