import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ContentEditor } from "./ContentEditor"
import { canSave, type Draft } from "./draft"

type Props = {
  draft: Draft
  onChange: (changes: Partial<Draft>) => void
  onCancel: () => void
  onSave: () => void
}

export function EditModule({ draft, onChange, onCancel, onSave }: Props) {
  return (
    <main className="min-h-0 flex-1">
      <form
        className="flex h-full flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[800px] flex-col gap-6 px-10 pt-12 pb-10">
            <h1 className="text-3xl font-semibold tracking-tight">{draft.module ? "Edit Module" : "Add Module"}</h1>
            <div className="flex flex-col gap-2">
              <Label htmlFor="module-title">Title</Label>
              <Input
                id="module-title"
                autoComplete="off"
                autoFocus
                value={draft.title}
                onChange={(event) => onChange({ title: event.target.value })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <span id="content-label" className="text-sm leading-none font-medium">
                Content
              </span>
              <p id="content-help" className="text-sm text-muted-foreground">
                Paste the lesson email here. Headings, lists, links and code are kept; images are left out.
              </p>
              <ContentEditor
                html={draft.html}
                onChange={(html) => onChange({ html })}
                labelledBy="content-label"
                describedBy="content-help"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t px-5 py-3">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          {/* Disabled also stops Enter in the title field from saving. */}
          <Button type="submit" disabled={!canSave(draft)}>
            Save Module
          </Button>
        </div>
      </form>
    </main>
  )
}
