import { TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { Loaded } from "./storage"

export function StorageAlerts({ loaded, saveFailed }: { loaded: Loaded; saveFailed: boolean }) {
  return (
    <>
      {saveFailed && (
        <StorageAlert title="This browser can't save your changes">
          Anything new will be lost when you close or reload this page. This message goes away once saving works again.
        </StorageAlert>
      )}
      {loaded.state === "unreadable" && (
        <StorageAlert title="Your saved data couldn't be read">
          The app has started again with the Modules of the course.
          {loaded.kept && " The data itself is kept in this browser's storage as “course-tracker-unreadable”."}
        </StorageAlert>
      )}
    </>
  )
}

function StorageAlert({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Alert variant="destructive" className="rounded-none border-x-0 border-t-0 px-5">
      <TriangleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="block">{children}</AlertDescription>
    </Alert>
  )
}
