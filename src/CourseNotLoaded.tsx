import { TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export function CourseNotLoaded() {
  return (
    <main className="mx-auto flex max-w-[560px] flex-col items-start gap-4 px-5 py-16">
      <Alert variant="destructive">
        <TriangleAlert />
        <AlertTitle>The course couldn't be loaded</AlertTitle>
        <AlertDescription>
          Check your connection, then reload. Any Notes and Done marks you saved are still in this browser.
        </AlertDescription>
      </Alert>
      <Button variant="outline" onClick={() => location.reload()}>
        Reload
      </Button>
    </main>
  )
}
