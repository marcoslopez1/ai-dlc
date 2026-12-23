import { describe, expect, test } from "vitest"
import {
  addModule,
  backupIsOverdue,
  createBackup,
  editModule,
  firstModuleToOpen,
  openModule,
  progress,
  readBackup,
  readTracker,
  setDone,
  setNotes,
  startingTracker,
  type Tracker,
} from "./tracker"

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
  test("puts it at the end of Course order with its Content, not Done and with empty Notes", () => {
    const { modules } = addModule(startingTracker(), { title: "Extra practice", html: "<p>Try it</p>" })
    expect(modules).toHaveLength(8)
    expect(modules[7]).toMatchObject({ title: "Extra practice", html: "<p>Try it</p>", notes: "", done: false })
  })

  test("gives every Module its own ID, even with the same title", () => {
    const { modules } = addModule(addModule(startingTracker(), { title: "Extra", html: "" }), { title: "Extra", html: "" })
    expect(new Set(modules.map((m) => m.id)).size).toBe(9)
  })

  test("never reuses the ID of a Module that is gone", () => {
    const before = addModule(startingTracker(), { title: "Extra", html: "" })
    const { modules } = addModule({ ...before, modules: before.modules.toSpliced(2, 1) }, { title: "Another", html: "" })
    expect(before.modules.map((m) => m.id)).not.toContain(modules.at(-1)!.id)
  })

  test("leaves out spaces around the title", () => {
    expect(addModule(startingTracker(), { title: "  Extra ", html: "" }).modules[7]!.title).toBe("Extra")
  })
})

describe("editing a Module", () => {
  test("changes its title and Content and leaves its Notes, Done mark, ID and place alone", () => {
    const start = startingTracker()
    const before = { ...start.modules[1]!, notes: "Ask more questions", done: true }
    const tracker = { ...start, modules: start.modules.with(1, before) }

    const { modules } = editModule(tracker, before.id, { title: " Grill me ", html: "<p>New</p>" })

    expect(modules[1]).toEqual({ ...before, title: "Grill me", html: "<p>New</p>" })
    expect(modules.toSpliced(1, 1)).toEqual(start.modules.toSpliced(1, 1))
  })
})

describe("Notes", () => {
  const tracker = markDone(startingTracker(), 2)
  const id = tracker.modules[1]!.id

  test("belong to one Module, and changing them leaves everything else alone", () => {
    const { modules } = setNotes(tracker, id, " Ask more\nquestions ")
    expect(modules[1]).toEqual({ ...tracker.modules[1], notes: " Ask more\nquestions " })
    expect(modules.toSpliced(1, 1)).toEqual(tracker.modules.toSpliced(1, 1))
  })

  test("stay when the Module is marked not Done", () => {
    expect(setDone(setNotes(tracker, id, "Keep me"), id, false).modules[1]).toMatchObject({ notes: "Keep me", done: false })
  })
})

describe("the open Module", () => {
  test("is the chosen one, even when it is Done", () => {
    const tracker = markDone(startingTracker(), 1, 5)
    expect(openModule(tracker, tracker.modules[4]!.id)?.title).toBe("Sandcastle")
  })

  test("is the first one that isn't Done when the chosen one is gone", () => {
    const tracker = markDone(startingTracker(), 1)
    const gone = tracker.modules[4]!.id
    expect(openModule({ ...tracker, modules: tracker.modules.toSpliced(4, 1) }, gone)?.title).toBe("Grill with docs")
  })

  test("is none when there are no Modules", () => {
    expect(openModule({ ...startingTracker(), modules: [] }, "start-1")).toBeUndefined()
  })
})

describe("reading stored data", () => {
  const good = markDone(addModule(startingTracker(), { title: "Extra", html: "" }), 2)
  const stored = (change: object) => ({ ...good, ...change })
  const withModule = (change: object) => stored({ modules: [{ ...good.modules[0], ...change }] })

  test("accepts everything the tracker makes", () => {
    expect(readTracker(JSON.parse(JSON.stringify(good)))).toEqual(good)
    expect(readTracker(stored({ modules: [], lastBackupAt: "2026-12-01T10:00:00.000Z" }))).not.toBeNull()
  })

  test.each([
    ["nothing", null],
    ["text", "hello"],
    ["a list", []],
    ["an empty object", {}],
    ["an unknown version", stored({ version: 2 })],
    ["Modules that aren't a list", stored({ modules: {} })],
    ["an empty Module", stored({ modules: [null] })],
    ["a Module without an ID", withModule({ id: undefined })],
    ["a Module without a title", withModule({ title: undefined })],
    ["a Module with damaged Content", withModule({ html: 3 })],
    ["a Module with damaged Notes", withModule({ notes: null })],
    ["a Module with a damaged Done mark", withModule({ done: "yes" })],
    ["two Modules with the same ID", stored({ modules: [good.modules[0], good.modules[0]] })],
    ["a missing last Backup date", stored({ lastBackupAt: undefined })],
    ["a last Backup date that isn't a date", stored({ lastBackupAt: "soon" })],
  ])("rejects %s", (_, data) => {
    expect(readTracker(data)).toBeNull()
  })
})

describe("a Backup", () => {
  const exportedAt = new Date("2026-12-01T10:00:00.000Z")
  const asIs = (html: string) => html
  const full = () => {
    const tracker = addModule(markDone(startingTracker(), 2), { title: "Extra", html: "<p>Try it</p>" })
    return setNotes(tracker, "start-3", 'My "notes"\n')
  }

  test("brings back every Module with its title, Content, Notes, Done mark and position", () => {
    const tracker = full()
    const read = readBackup(JSON.stringify(createBackup(tracker, exportedAt)), asIs)
    expect(read).toEqual({ state: "read", tracker: { ...tracker, lastBackupAt: "2026-12-01T10:00:00.000Z" } })
  })

  test("has its Content limited when it is read, and nothing else", () => {
    const tracker = full()
    const read = readBackup(JSON.stringify(createBackup(tracker, exportedAt)), (html) => html.toUpperCase())
    expect(read).toMatchObject({ state: "read", tracker: { modules: tracker.modules.with(7, { ...tracker.modules[7]!, html: "<P>TRY IT</P>" }) } })
  })

  const good = createBackup(startingTracker(), exportedAt)
  const file = (change: object) => JSON.stringify({ ...good, ...change })

  test.each([
    ["an empty file", ""],
    ["text", "Dear learner"],
    ["a file cut short", JSON.stringify(good).slice(0, -20)],
    ["another app's JSON", '{"name":"course-tracker","version":"1.0.0"}'],
    ["another app's JSON with a version number", '{"version":3,"sources":[]}'],
    ["a file without its Modules", file({ modules: undefined })],
    ["a file without its format version", file({ version: undefined })],
    ["a Module without its Notes", file({ modules: [{ ...good.modules[0], notes: undefined }] })],
    ["a file without its export date", file({ lastBackupAt: null })],
  ])("rejects %s", (_, text) => {
    expect(readBackup(text, asIs)).toEqual({ state: "not a Backup" })
  })

  test("says when a file has a format version it doesn't know, whatever its Modules look like", () => {
    expect(readBackup(file({ version: 2, modules: [{ shape: "new" }] }), asIs)).toEqual({ state: "unknown version" })
  })
})

describe("the Backup reminder", () => {
  const now = new Date("2026-12-23T10:00:00.000Z")
  const start = startingTracker()

  test.each([
    ["stays away while there is nothing of the learner's", start, false],
    ["stays away while a Module is only renamed", editModule(start, "start-1", { title: "Choose", html: "" }), false],
    ["shows once there are Notes", setNotes(start, "start-1", "Mine"), true],
    ["shows once a Module is Done", markDone(start, 1), true],
    ["shows once Content is changed", editModule(start, "start-1", { title: "Pick your path", html: "<p>Hi</p>" }), true],
    ["shows once a Module is added with Content", addModule(start, { title: "Extra", html: "<p>Hi</p>" }), true],
  ])("without a Backup, %s", (_, tracker, overdue) => {
    expect(backupIsOverdue(tracker, now)).toBe(overdue)
  })

  test.each([
    ["stays away when the last Backup is exactly two weeks old", "2026-12-09T10:00:00.000Z", false],
    ["shows when it is over two weeks old", "2026-12-09T09:59:59.000Z", true],
  ])("%s", (_, lastBackupAt, overdue) => {
    expect(backupIsOverdue({ ...markDone(start, 1), lastBackupAt }, now)).toBe(overdue)
  })
})
