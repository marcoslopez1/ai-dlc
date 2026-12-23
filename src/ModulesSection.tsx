import { ArrowDown, ArrowUp, Copy, Pencil, Plus, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ConfirmDialog } from "./ConfirmDialog"
import { DoneBadge } from "./DoneBadge"
import { hasOriginal, type Module, type Tracker } from "./tracker"

export type ModuleActions = {
  onEdit: (module: Module) => void
  onMove: (module: Module, direction: "up" | "down") => void
  onDuplicate: (module: Module) => void
  onDelete: (module: Module) => void
}

type Props = ModuleActions & { tracker: Tracker; onAdd: () => void }

export function ModulesSection({ tracker, onAdd, ...actions }: Props) {
  const { modules } = tracker
  const addButton = useRef<HTMLButtonElement>(null)
  // Stays set while the dialog closes, so that its text doesn't disappear first.
  const [toDelete, setToDelete] = useState<Module>()
  const [asking, setAsking] = useState(false)
  const deleteButtons = useRef(new Map<string, HTMLButtonElement>())
  /** Where a Module was that has just been deleted. */
  const gap = useRef<number>(undefined)

  const confirmDelete = (module: Module) => {
    gap.current = modules.indexOf(module)
    actions.onDelete(module)
  }
  /** The button that opened the dialog is gone after deleting, so the next Module's takes its place, or Add Module. */
  const focusAfterDelete = (event: Event) => {
    if (gap.current === undefined) return
    const neighbour = modules[Math.min(gap.current, modules.length - 1)]
    gap.current = undefined
    event.preventDefault()
    const button = neighbour ? deleteButtons.current.get(neighbour.id) : addButton.current
    button?.focus()
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="modules-heading" className="text-lg font-semibold">
            Modules
          </h2>
          <p className="text-sm text-muted-foreground">Listed in Course order, which Previous and Next follow.</p>
        </div>
        <Button ref={addButton} onClick={onAdd}>
          <Plus /> Add Module
        </Button>
      </div>
      {modules.length > 0 ? (
        <div className="overflow-hidden rounded-lg border">
          <Table aria-labelledby="modules-heading" className="min-w-160 [&_:is(td,th)]:px-3">
            <TableHeader className="[&_th]:text-muted-foreground">
              <TableRow className="hover:bg-transparent">
                <TableHead>Order</TableHead>
                <TableHead className="w-2/5">Module</TableHead>
                <TableHead>Content</TableHead>
                <TableHead>Done</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modules.map((module, i) => (
                <TableRow key={module.id}>
                  <TableCell>
                    <div className="flex items-center">
                      <span className="w-6 text-muted-foreground tabular-nums">{i + 1}</span>
                      <MoveButtons
                        title={module.title}
                        first={i === 0}
                        last={i === modules.length - 1}
                        onMove={(direction) => actions.onMove(module, direction)}
                      />
                    </div>
                  </TableCell>
                  <TableHead scope="row" className="py-2 wrap-anywhere whitespace-normal">
                    {module.title}
                  </TableHead>
                  <TableCell>{module.html ? "Added" : <span className="text-muted-foreground">Empty</span>}</TableCell>
                  <TableCell>
                    {module.done ? <DoneBadge /> : <span className="text-muted-foreground">Not done</span>}
                  </TableCell>
                  <TableCell>
                    <div className="-ml-2.5 flex">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${module.title}`}
                        title="Edit"
                        onClick={() => actions.onEdit(module)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Duplicate ${module.title}`}
                        title="Duplicate"
                        onClick={() => actions.onDuplicate(module)}
                      >
                        <Copy />
                      </Button>
                      <Button
                        ref={(button) => {
                          if (button) deleteButtons.current.set(module.id, button)
                          return () => void deleteButtons.current.delete(module.id)
                        }}
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${module.title}`}
                        title="Delete"
                        onClick={() => {
                          setToDelete(module)
                          setAsking(true)
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed px-6 py-12 text-center">
          <h3 className="font-semibold">No Modules yet</h3>
          <p className="text-sm text-muted-foreground">Add one, or import a Backup.</p>
        </div>
      )}
      <ConfirmDialog
        open={asking}
        title={`Delete ${toDelete?.title}?`}
        confirmLabel="Delete Module"
        destructive
        onClose={() => setAsking(false)}
        onConfirm={() => toDelete && confirmDelete(toDelete)}
        onCloseAutoFocus={focusAfterDelete}
      >
        {toDelete && whatIsLost(tracker, toDelete)}
      </ConfirmDialog>
    </section>
  )
}

function whatIsLost(tracker: Tracker, { id, html, notes }: Module): string {
  const lost = [html && "Content", notes && "Notes"].filter(Boolean).join(" and ")
  return [
    lost && `Its ${lost} will be deleted too.`,
    hasOriginal(tracker, id) && "It won't come back with course updates.",
    "This can't be undone.",
  ]
    .filter(Boolean)
    .join(" ")
}

type MoveProps = { title: string; first: boolean; last: boolean; onMove: (direction: "up" | "down") => void }

function MoveButtons({ title, first, last, onMove }: MoveProps) {
  const up = useRef<HTMLButtonElement>(null)
  const down = useRef<HTMLButtonElement>(null)
  const pressed = useRef<"up" | "down">(undefined)

  // At the end, the pressed button is disabled and would lose the focus.
  useEffect(() => {
    if (first && pressed.current === "up") down.current?.focus()
    if (last && pressed.current === "down") up.current?.focus()
    pressed.current = undefined
  }, [first, last])

  const move = (direction: "up" | "down") => {
    pressed.current = direction
    onMove(direction)
  }

  return (
    <>
      <Button
        ref={up}
        variant="ghost"
        size="icon"
        disabled={first}
        aria-label={`Move ${title} up`}
        title="Move up"
        onClick={() => move("up")}
      >
        <ArrowUp />
      </Button>
      <Button
        ref={down}
        variant="ghost"
        size="icon"
        disabled={last}
        aria-label={`Move ${title} down`}
        title="Move down"
        onClick={() => move("down")}
      >
        <ArrowDown />
      </Button>
    </>
  )
}
