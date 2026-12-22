import { describe, expect, test } from "vitest"
import { firstModuleToOpen, progress, setDone, startingTracker, type Tracker } from "./tracker"

const markDone = (tracker: Tracker, ...positions: number[]) =>
  positions.reduce((t, position) => setDone(t, t.modules[position - 1]!.id, true), tracker)

describe("Progress", () => {
  test("is none of 7 at the start", () => {
    expect(progress(startingTracker())).toEqual({ done: 0, total: 7 })
  })

  test("counts the Modules that are Done", () => {
    expect(progress(markDone(startingTracker(), 1, 4, 6))).toEqual({ done: 3, total: 7 })
  })

  test("is 7 of 7 when every Module is Done", () => {
    expect(progress(markDone(startingTracker(), 1, 2, 3, 4, 5, 6, 7))).toEqual({ done: 7, total: 7 })
  })

  test("goes back down when a Module is marked not Done", () => {
    const tracker = markDone(startingTracker(), 1, 2)
    expect(progress(setDone(tracker, tracker.modules[0]!.id, false))).toEqual({ done: 1, total: 7 })
  })
})

describe("the Module that opens first", () => {
  test("is the first Module when none is Done", () => {
    expect(firstModuleToOpen(startingTracker())?.title).toBe("Pick your path")
  })

  test("is the first one in Course order that isn't Done, even after a gap", () => {
    expect(firstModuleToOpen(markDone(startingTracker(), 1, 2, 4))?.title).toBe("Prototype and handoff")
  })

  test("is the first Module when all are Done", () => {
    expect(firstModuleToOpen(markDone(startingTracker(), 1, 2, 3, 4, 5, 6, 7))?.title).toBe("Pick your path")
  })
})
