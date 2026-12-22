import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Props = {
  heading: string
  title: string
  onTitleChange: (title: string) => void
  onCancel: () => void
  onSave: () => void
}

export function EditModule({ heading, title, onTitleChange, onCancel, onSave }: Props) {
  return (
    <main className="min-w-0 flex-1">
      <form
        className="flex h-full flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[800px] flex-col gap-6 px-10 pt-12 pb-10">
            <h1 className="text-3xl font-semibold tracking-tight">{heading}</h1>
            <div className="flex flex-col gap-2">
              <Label htmlFor="module-title">Title</Label>
              <Input
                id="module-title"
                autoComplete="off"
                autoFocus
                value={title}
                onChange={(event) => onTitleChange(event.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-5 py-3">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          {/* Disabled also stops Enter in the title field from saving. */}
          <Button type="submit" disabled={!title.trim()}>
            Save Module
          </Button>
        </div>
      </form>
    </main>
  )
}
