import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"

export function NoModules({ onAdd }: { onAdd: () => void }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-8">
      <h1 className="font-semibold">No Modules yet</h1>
      <Button variant="outline" onClick={onAdd}>
        <Plus /> Add Module
      </Button>
    </main>
  )
}
