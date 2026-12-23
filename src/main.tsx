import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { loadCourse } from "./courseFile"
import { CourseNotLoaded } from "./CourseNotLoaded"
import "./index.css"

const root = createRoot(document.getElementById("root")!)

loadCourse().then(
  (course) =>
    root.render(
      <StrictMode>
        <App course={course} />
      </StrictMode>
    ),
  (error: unknown) => {
    console.error(error)
    root.render(<CourseNotLoaded />)
  }
)
