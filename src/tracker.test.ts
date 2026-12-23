import { readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import {
  addModule,
  backupIsOverdue,
  createBackup,
  createCourse,
  deleteModule,
  duplicateModule,
  editModule,
  firstModuleToOpen,
  hasOriginal,
  moveModule,
  openModule,
  originalToRestore,
  progress,
  readBackup,
  readCourse,
  readTracker,
  setDone,
  setNotes,
  startingTracker,
  updateFromCourse,
  type Course,
  type Tracker,
} from "./tracker"

/** The course as it was when learners had to paste its Content themselves. */
const COURSE: Course = {
  version: 1,
  modules: [
    "Pick your path",
    "Grill with docs",
    "Prototype and handoff",
    "Spec and tickets",
    "Sandcastle",
    "Code review",
    "The full loop",
  ].map((title, i) => ({ id: `start-${i + 1}`, title, html: "" })),
}
const start = () => startingTracker(COURSE)

const markDone = (tracker: Tracker, ...positions: number[]) =>
  positions.reduce((t, position) => setDone(t, t.modules[position - 1]!.id, true), tracker)

describe("Progress", () => {
  test("is none of 7 at the start", () => {
    expect(progress(start())).toEqual({ done: 0, total: 7 })
  })

  test("counts the Modules that are Done", () => {
    expect(progress(markDone(start(), 1, 4, 6))).toEqual({ done: 3, total: 7 })
  })

  test("is 7 of 7 when every Module is Done", () => {
    expect(progress(markDone(start(), 1, 2, 3, 4, 5, 6, 7))).toEqual({ done: 7, total: 7 })
  })

  test("goes back down when a Module is marked not Done", () => {
    const tracker = markDone(start(), 1, 2)
    expect(progress(setDone(tracker, tracker.modules[0]!.id, false))).toEqual({ done: 1, total: 7 })
  })
})

describe("the Module that opens first", () => {
  test("is the first Module when none is Done", () => {
    expect(firstModuleToOpen(start())?.title).toBe("Pick your path")
  })

  test("is the first one in Course order that isn't Done, even after a gap", () => {
    expect(firstModuleToOpen(markDone(start(), 1, 2, 4))?.title).toBe("Prototype and handoff")
  })

  test("is the first Module when all are Done", () => {
    expect(firstModuleToOpen(markDone(start(), 1, 2, 3, 4, 5, 6, 7))?.title).toBe("Pick your path")
  })
})

describe("adding a Module", () => {
  test("puts it at the end of Course order with its Content, not Done and with empty Notes", () => {
    const { modules } = addModule(start(), { title: "Extra practice", html: "<p>Try it</p>" })
    expect(modules).toHaveLength(8)
    expect(modules[7]).toMatchObject({ title: "Extra practice", html: "<p>Try it</p>", notes: "", done: false })
  })

  test("gives every Module its own ID, even with the same title", () => {
    const { modules } = addModule(addModule(start(), { title: "Extra", html: "" }), { title: "Extra", html: "" })
    expect(new Set(modules.map((m) => m.id)).size).toBe(9)
  })

  test("never reuses the ID of a Module that is gone", () => {
    const before = addModule(start(), { title: "Extra", html: "" })
    const { modules } = addModule({ ...before, modules: before.modules.toSpliced(2, 1) }, { title: "Another", html: "" })
    expect(before.modules.map((m) => m.id)).not.toContain(modules.at(-1)!.id)
  })

  test("leaves out spaces around the title", () => {
    expect(addModule(start(), { title: "  Extra ", html: "" }).modules[7]!.title).toBe("Extra")
  })
})

describe("editing a Module", () => {
  test("changes its title and Content and leaves its Notes, Done mark, ID and place alone", () => {
    const start = startingTracker(COURSE)
    const before = { ...start.modules[1]!, notes: "Ask more questions", done: true }
    const tracker = { ...start, modules: start.modules.with(1, before) }

    const { modules } = editModule(tracker, before.id, { title: " Grill me ", html: "<p>New</p>" })

    expect(modules[1]).toEqual({ ...before, title: "Grill me", html: "<p>New</p>" })
    expect(modules.toSpliced(1, 1)).toEqual(start.modules.toSpliced(1, 1))
  })
})

describe("organising the course", () => {
  const ids = (tracker: Tracker) => tracker.modules.map((m) => m.id).join(" ")
  const three = startingTracker({ version: 1, modules: COURSE.modules.slice(0, 3) })

  test("moves a Module up or down by one place", () => {
    expect(ids(moveModule(three, "start-3", "up"))).toBe("start-1 start-3 start-2")
    expect(ids(moveModule(three, "start-1", "down"))).toBe("start-2 start-1 start-3")
  })

  test("leaves everything as it is when a Module can't move any further", () => {
    expect(moveModule(three, "start-1", "up")).toEqual(three)
    expect(moveModule(three, "start-3", "down")).toEqual(three)
  })

  test("puts a Duplicate right after the first one, with its Content but without its Notes and Done mark", () => {
    const text = { title: "Pick your path", html: "<p>Hi</p>" }
    const tracker = setNotes(markDone(editModule(three, "start-1", text), 1), "start-1", "Mine")
    const { modules } = duplicateModule(tracker, "start-1")
    expect(modules).toHaveLength(4)
    expect(modules.toSpliced(1, 1)).toEqual(tracker.modules)
    expect(modules[1]).toMatchObject({ title: "Pick your path (copy)", html: "<p>Hi</p>", notes: "", done: false })
    expect(tracker.modules.map((m) => m.id)).not.toContain(modules[1]!.id)
  })

  test("gives a Duplicate no Original, so course updates don't touch it", () => {
    const tracker = duplicateModule(three, "start-1")
    const copy = tracker.modules[1]!
    expect(hasOriginal(tracker, "start-1")).toBe(true)
    expect(hasOriginal(tracker, copy.id)).toBe(false)
    const updated = updateFromCourse(tracker, { version: 1, modules: [{ ...COURSE.modules[0]!, html: "<p>New</p>" }] })
    expect(updated.modules).toContainEqual(copy)
  })

  test("deletes only the Module that was chosen, for good", () => {
    const tracker = deleteModule(three, "start-2")
    expect(ids(tracker)).toBe("start-1 start-3")
    expect(ids(updateFromCourse(tracker, { version: 1, modules: COURSE.modules.slice(0, 3) }))).toBe("start-1 start-3")
  })
})

describe("Notes", () => {
  const tracker = markDone(start(), 2)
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
    const tracker = markDone(start(), 1, 5)
    expect(openModule(tracker, tracker.modules[4]!.id)?.title).toBe("Sandcastle")
  })

  test("is the first one that isn't Done when the chosen one is gone", () => {
    const tracker = markDone(start(), 1)
    const gone = tracker.modules[4]!.id
    expect(openModule({ ...tracker, modules: tracker.modules.toSpliced(4, 1) }, gone)?.title).toBe("Grill with docs")
  })

  test("is none when there are no Modules", () => {
    expect(openModule({ ...start(), modules: [] }, "start-1")).toBeUndefined()
  })
})

describe("reading stored data", () => {
  const good = markDone(addModule(start(), { title: "Extra", html: "" }), 2)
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
    const tracker = addModule(markDone(start(), 2), { title: "Extra", html: "<p>Try it</p>" })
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

  test("doesn't make a Module look edited when limiting changes its Content", () => {
    const tracker = startingTracker(course(lesson("a")))
    const read = readBackup(JSON.stringify(createBackup(tracker, exportedAt)), (html) => html.toUpperCase())
    if (read.state !== "read") throw new Error(read.state)
    expect(originalToRestore(read.tracker, "a")).toBeUndefined()
  })

  const good = createBackup(start(), exportedAt)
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
  const start = startingTracker(COURSE)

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

/** A made-up course. */
const lesson = (id: string, html = `<p>${id}</p>`) => ({ id, title: `Lesson ${id}`, html })
const course = (...modules: Course["modules"]): Course => ({ version: 1, modules })

describe("a course file", () => {
  const asIs = (html: string) => html

  test("gives a first visit every Module with its Original title and Content, Notes empty and not Done", () => {
    const tracker = startingTracker(readCourse(course(lesson("a"), lesson("b")), asIs)!)
    expect(tracker.modules).toEqual([
      { id: "a", title: "Lesson a", html: "<p>a</p>", notes: "", done: false },
      { id: "b", title: "Lesson b", html: "<p>b</p>", notes: "", done: false },
    ])
    expect(tracker.lastBackupAt).toBeNull()
  })

  test("has its Content limited, and only what belongs in it is kept", () => {
    const file = { version: 1, modules: [{ ...lesson("a"), title: " Lesson a ", notes: "Private", done: true }] }
    expect(readCourse(file, (html) => html.toUpperCase())).toEqual(course({ id: "a", title: "Lesson a", html: "<P>A</P>" }))
  })

  test.each([
    ["nothing", null],
    ["an unknown version", { ...course(lesson("a")), version: 2 }],
    ["Modules that aren't a list", { version: 1, modules: {} }],
    ["a Module without an ID", { version: 1, modules: [{ title: "A", html: "" }] }],
    ["a Module without Content", { version: 1, modules: [{ id: "a", title: "A" }] }],
    ["a Module with an empty title", course({ id: "a", title: " ", html: "" })],
    ["two Modules with the same ID", course(lesson("a"), lesson("a"))],
  ])("is rejected with %s", (_, data) => {
    expect(readCourse(data, asIs)).toBeNull()
  })

  test("in the repo can be read", () => {
    expect(readCourse(JSON.parse(readFileSync("src/course.json", "utf8")), asIs)).not.toBeNull()
  })
})

describe("data saved before the course had Originals", () => {
  const before = (tracker: Tracker) => {
    const { originals: _, ...old } = tracker
    return readTracker(JSON.parse(JSON.stringify(old)))!
  }
  const shared = course(...COURSE.modules.map((m) => ({ ...m, html: `<p>${m.title}</p>` })))

  test("gets the Content of Modules that the learner left as they were, and keeps Notes and Done marks", () => {
    const old = setNotes(markDone(start(), 1), "start-2", "Mine")
    const { modules } = updateFromCourse(before(old), shared)
    expect(modules).toEqual(old.modules.map((m) => ({ ...m, html: `<p>${m.title}</p>` })))
  })

  test("keeps Content that the learner pasted, and Modules that they renamed or added", () => {
    let old = editModule(start(), "start-1", { title: "Pick your path", html: "<p>Pasted</p>" })
    old = editModule(old, "start-2", { title: "Grill", html: "" })
    old = addModule(old, { title: "Extra", html: "" })
    const { modules } = updateFromCourse(before(old), shared)
    expect(modules).toHaveLength(8)
    for (const kept of [0, 1, 7]) expect(modules[kept]).toEqual(old.modules[kept])
    expect(modules[2]!.html).toBe("<p>Prototype and handoff</p>")
  })
})

describe("a course update", () => {
  const a = lesson("a")
  const b = lesson("b")
  const c = lesson("c")
  const titles = (tracker: Tracker) => tracker.modules.map((m) => m.title.replace("Lesson ", ""))
  const without = (tracker: Tracker, id: string) => ({ ...tracker, modules: tracker.modules.filter((m) => m.id !== id) })
  const corrected = { id: "b", title: "Better b", html: "<p>Better</p>" }
  const first = startingTracker(course(a, b, c))

  test("corrects a Module that the learner hasn't edited, and leaves its Notes and Done mark alone", () => {
    const tracker = setNotes(setDone(first, "b", true), "b", "Mine")
    const { modules } = updateFromCourse(tracker, course(a, corrected, c))
    expect(modules).toEqual([first.modules[0], { ...corrected, notes: "Mine", done: true }, first.modules[2]])
  })

  test.each([
    ["title", { title: "My title", html: b.html }],
    ["Content", { title: b.title, html: "<p>My Content</p>" }],
  ])("leaves a Module alone when its %s is edited, however often the course changes", (_, text) => {
    const tracker = editModule(first, "b", text)
    const once = updateFromCourse(tracker, course(a, corrected, c))
    const twice = updateFromCourse(once, course(a, { ...corrected, title: "Best b" }, c))
    expect(twice.modules).toEqual(tracker.modules)
  })

  test("corrects a Module again once an edit is undone by hand", () => {
    const undone = editModule(editModule(first, "b", { title: "My title", html: b.html }), "b", b)
    expect(updateFromCourse(undone, course(a, corrected, c)).modules[1]).toMatchObject(corrected)
  })

  test("changes nothing when the course is the same", () => {
    const tracker = setNotes(first, "a", "Mine")
    expect(updateFromCourse(tracker, course(a, b, c))).toEqual(tracker)
  })

  test("puts a new Module right after the one it follows in the course, wherever the learner has that", () => {
    const reordered = { ...first, modules: [first.modules[2]!, first.modules[0]!, first.modules[1]!] }
    const updated = updateFromCourse(reordered, course(a, lesson("new"), lesson("newer"), b, c))
    expect(titles(updated)).toEqual(["c", "a", "new", "newer", "b"])
    expect(updated.modules[2]).toEqual({ ...lesson("new"), notes: "", done: false })
  })

  test("puts a new Module at the end when the one it follows is gone", () => {
    expect(titles(updateFromCourse(without(first, "a"), course(a, lesson("new"), b, c)))).toEqual(["b", "c", "new"])
  })

  test("puts a new Module that starts the course at the start", () => {
    expect(titles(updateFromCourse(first, course(lesson("new"), a, b, c)))).toEqual(["new", "a", "b", "c"])
  })

  test("never brings back a Module that the learner deleted, even after a Backup or a break from the course", () => {
    let tracker = updateFromCourse(without(first, "b"), course(a, corrected, c))
    expect(titles(tracker)).toEqual(["a", "c"])
    const read = readBackup(JSON.stringify(createBackup(tracker, new Date())), (html) => html)
    if (read.state !== "read") throw new Error(read.state)
    tracker = updateFromCourse(read.tracker, course(a, c))
    tracker = updateFromCourse(tracker, course(a, b, c))
    expect(titles(tracker)).toEqual(["a", "c"])
  })

  test("doesn't bring Modules back after the learner deleted them all", () => {
    expect(updateFromCourse({ ...first, modules: [] }, course(a, b, c, lesson("d"))).modules).toMatchObject([lesson("d")])
  })

  test("takes away a Module that left the course, if the learner never used it", () => {
    expect(titles(updateFromCourse(first, course(a, c)))).toEqual(["a", "c"])
  })

  test.each([
    ["edits", editModule(first, "b", { title: "My title", html: b.html })],
    ["Notes", setNotes(first, "b", "Mine")],
    ["a Done mark", setDone(first, "b", true)],
  ])("makes a Module that left the course the learner's own when it has %s", (_, tracker) => {
    const left = updateFromCourse(tracker, course(a, c))
    expect(left.modules).toEqual(tracker.modules)
    expect(updateFromCourse(left, course(a, c)).modules).toEqual(tracker.modules)
  })

  test("never brings back a Module that the learner deleted after it left the course", () => {
    const deleted = without(updateFromCourse(setDone(first, "b", true), course(a, c)), "b")
    expect(titles(updateFromCourse(deleted, course(a, b, c)))).toEqual(["a", "c"])
    const read = readBackup(JSON.stringify(createBackup(deleted, new Date())), (html) => html)
    if (read.state !== "read") throw new Error(read.state)
    expect(titles(updateFromCourse(read.tracker, course(a, b, c)))).toEqual(["a", "c"])
  })

  test("corrects an unedited Module that left the course and came back, but not an edited one", () => {
    const back = (tracker: Tracker) => updateFromCourse(updateFromCourse(tracker, course(a, c)), course(a, corrected, c))
    expect(back(setDone(first, "b", true)).modules[1]).toEqual({ ...corrected, notes: "", done: true })
    const edited = editModule(first, "b", { title: "My title", html: b.html })
    expect(back(edited).modules).toEqual(edited.modules)
  })

  test("brings back a Module that left the course unused, when it returns", () => {
    expect(titles(updateFromCourse(updateFromCourse(first, course(a, c)), course(a, b, c)))).toEqual(["a", "b", "c"])
  })

  test("doesn't take away a Module of the learner's own once its Notes are cleared", () => {
    const left = updateFromCourse(setNotes(first, "b", "Mine"), course(a, c))
    expect(titles(updateFromCourse(setNotes(left, "b", ""), course(a, c)))).toEqual(["a", "b", "c"])
  })

  test("never touches a Module that the learner added", () => {
    const tracker = addModule(first, { title: b.title, html: b.html })
    expect(updateFromCourse(tracker, course(a, corrected, c)).modules[3]).toEqual(tracker.modules[3])
  })

  test("doesn't add a second copy of a Module that the owner made in this Tracker, or change it", () => {
    const tracker = addModule(first, { title: "Extra", html: "<p>Newer than the course</p>" })
    const made = tracker.modules[3]!
    const updated = updateFromCourse(tracker, course(a, b, c, { id: made.id, title: "Extra", html: "<p>Extra</p>" }))
    expect(updated.modules).toEqual(tracker.modules)
  })

  test("doesn't count as something to back up, even for a Module that the learner only renamed", () => {
    const now = new Date("2026-12-23T10:00:00.000Z")
    expect(backupIsOverdue(updateFromCourse(first, course(a, corrected, c)), now)).toBe(false)

    let renamed = editModule(first, "b", { title: "My title", html: b.html })
    renamed = updateFromCourse(renamed, course(a, corrected, c))
    renamed = updateFromCourse(renamed, course(a, { ...corrected, html: "<p>Best</p>" }, c))
    expect(backupIsOverdue(renamed, now)).toBe(false)
    expect(backupIsOverdue(editModule(renamed, "b", { title: "My title", html: "" }), now)).toBe(true)
    expect(backupIsOverdue(editModule(renamed, "b", { title: "My title", html: "<p>Mine</p>" }), now)).toBe(true)
  })
})

describe("restoring an Original", () => {
  const first = startingTracker(course(lesson("a"), lesson("b")))
  const edited = editModule(setNotes(setDone(first, "a", true), "a", "Mine"), "a", { title: "My title", html: "<p>Mine</p>" })

  test("brings back the title and Content, keeps the Notes and Done mark, and lets corrections in again", () => {
    const restored = editModule(edited, "a", originalToRestore(edited, "a")!)
    expect(restored.modules[0]).toEqual({ ...lesson("a"), notes: "Mine", done: true })
    const corrected = { ...lesson("a"), html: "<p>Better</p>" }
    expect(updateFromCourse(restored, course(corrected, lesson("b"))).modules[0]).toMatchObject(corrected)
  })

  test("uses the latest Original", () => {
    const corrected = { ...lesson("a"), html: "<p>Better</p>" }
    expect(originalToRestore(updateFromCourse(edited, course(corrected, lesson("b"))), "a")).toEqual(corrected)
  })

  test("isn't offered for a Module that is the same as its Original or has none", () => {
    expect(originalToRestore(edited, "b")).toBeUndefined()
    const added = addModule(first, { title: "Extra", html: "" })
    expect(originalToRestore(added, added.modules[2]!.id)).toBeUndefined()
    const left = updateFromCourse(edited, course(lesson("b")))
    expect(originalToRestore(left, "a")).toBeUndefined()
  })
})

test("an exported course has every Module's title, Content and order, without Notes and Done marks", () => {
  const tracker = setNotes(setDone(startingTracker(course(lesson("b"), lesson("a"))), "a", true), "b", "Private")
  const edited = editModule(tracker, "a", { title: "My title", html: "<p>Mine</p>" })
  expect(createCourse(edited)).toEqual(course(lesson("b"), { id: "a", title: "My title", html: "<p>Mine</p>" }))
})
