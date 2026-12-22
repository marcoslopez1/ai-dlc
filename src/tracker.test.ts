import { describe, expect, test } from "vitest"
import { addModule, editModule, firstModuleToOpen, progress, setDone, startingTracker, type Tracker } from "./tracker"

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

describe("adding a Module", () => {
  test("puts it at the end of Course order, not Done, with empty Content and Notes", () => {
    const { modules } = addModule(startingTracker(), "Extra practice")
    expect(modules).toHaveLength(8)
    expect(modules[7]).toMatchObject({ title: "Extra practice", html: "", notes: "", done: false })
  })

  test("gives every Module its own ID, even with the same title", () => {
    const { modules } = addModule(addModule(startingTracker(), "Extra"), "Extra")
    expect(new Set(modules.map((m) => m.id)).size).toBe(9)
  })

  test("never reuses the ID of a Module that is gone", () => {
    const before = addModule(startingTracker(), "Extra")
    const { modules } = addModule({ ...before, modules: before.modules.toSpliced(2, 1) }, "Another")
    expect(before.modules.map((m) => m.id)).not.toContain(modules.at(-1)!.id)
  })

  test("leaves out spaces around the title", () => {
    expect(addModule(startingTracker(), "  Extra ").modules[7]!.title).toBe("Extra")
  })
})

describe("editing a Module", () => {
  test("changes its title and leaves its Notes, Done mark, ID and place alone", () => {
    const start = startingTracker()
    const before = { ...start.modules[1]!, notes: "Ask more questions", done: true }
    const tracker = { ...start, modules: start.modules.with(1, before) }

    const { modules } = editModule(tracker, before.id, { title: " Grill me " })

    expect(modules[1]).toEqual({ ...before, title: "Grill me" })
    expect(modules.toSpliced(1, 1)).toEqual(start.modules.toSpliced(1, 1))
  })
})
