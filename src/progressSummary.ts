import { progress, type Tracker } from "./tracker"

export function progressSummary(tracker: Tracker): string {
  const { done, total } = progress(tracker)
  return `${done} of ${total} done`
}
