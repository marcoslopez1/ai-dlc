import { useRef, useState } from "react"
import { loadTracker, saveTracker } from "./storage"
import { startingTracker, updateFromCourse, type Course, type Tracker } from "./tracker"

type Change = (tracker: Tracker) => Tracker

/** Holds the current Tracker. Every change goes through here, so that every change is saved and a failed save is noticed. */
export function useTracker(course: Course) {
  const [loaded, setLoaded] = useState(loadTracker)
  // A course update isn't saved until the learner changes something: until then, every visit works it out again.
  const [tracker, setTracker] = useState(() =>
    loaded.state === "loaded" ? updateFromCourse(loaded.tracker, course) : startingTracker(course)
  )
  const [saveFailed, setSaveFailed] = useState(false)
  // Up to date even between renders, so that two quick changes build on each other.
  const latest = useRef(tracker)

  const save = (next: Tracker) => {
    const saved = saveTracker(next)
    setSaveFailed(!saved)
    return saved
  }
  const show = (next: Tracker) => {
    latest.current = next
    setTracker(next)
  }

  const changeIfSaved = (change: Change) => {
    const next = change(latest.current)
    const saved = save(next)
    if (saved) show(next)
    return saved
  }

  return {
    tracker,
    loaded,
    /** True from a failed save until one succeeds. */
    saveFailed,
    /** Makes the change even if it can't be saved, so nothing the learner did disappears from the screen. Returns the result. */
    change(change: Change) {
      const next = change(latest.current)
      show(next)
      save(next)
      return next
    },
    /** Makes the change only if it can be saved. Returns whether it was. */
    changeIfSaved,
    /** Replaces everything and brings it up to date with the course, only if it can be saved. What was loaded at the start no longer matters then. */
    replaceIfSaved(replacement: Tracker) {
      const next = updateFromCourse(replacement, course)
      const saved = changeIfSaved(() => next)
      if (saved) setLoaded({ state: "loaded", tracker: next })
      // It may only have been too big. Saving the current Tracker again shows whether the learner's changes are at risk.
      else save(latest.current)
      return saved
    },
  }
}
