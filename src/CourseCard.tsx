import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SettingsCard } from "./SettingsCard"

export function CourseCard({ onExport }: { onExport: () => void }) {
  return (
    <SettingsCard
      id="course-heading"
      title="Course"
      actions={
        <Button variant="outline" onClick={onExport}>
          <Download /> Export course
        </Button>
      }
    >
      <p className="max-w-[56ch] text-pretty text-muted-foreground">
        For whoever prepares the lessons: a file with every Module's title and Content, in Course order. Notes and Done
        marks are left out, so it can't replace a Backup.
      </p>
    </SettingsCard>
  )
}
