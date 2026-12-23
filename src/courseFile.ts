import { limitContent } from "./contentFormats"
// A file of its own, so that the browser tests can replace it. Its name changes with its text, like the app's code.
import courseUrl from "./course.json?url&no-inline"
import { downloadJson } from "./download"
import { readCourse, type Course } from "./tracker"

/** Fails when the course can't be fetched or read. */
export async function loadCourse(): Promise<Course> {
  const response = await fetch(courseUrl)
  if (!response.ok) throw new Error(`The course file answered ${response.status}`)
  const course = readCourse(await response.json(), limitContent)
  if (!course) throw new Error("The course file isn't valid")
  return course
}

/** Named like the file in the repo that it replaces. */
export function downloadCourse(course: Course): void {
  downloadJson(course, "course.json")
}
