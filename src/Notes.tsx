import { useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import type { Module } from "./tracker"

/** Give it the Module's ID as its key: it reads the Module's Notes only when it first shows. */
export function Notes({ module, onChange }: { module: Module; onChange: (notes: string) => void }) {
  // After that the browser holds them. If React set them on every key, undo would go back one letter at a time.
  const [initial] = useState(module.notes)

  return (
    <section aria-labelledby="notes-heading" className="flex w-92 shrink-0 flex-col border-l">
      <h2 id="notes-heading" className="px-6 pt-14 pb-2 text-base font-semibold">
        Notes
      </h2>
      <Textarea
        aria-label={`Notes for ${module.title}`}
        placeholder="What did you try? What worked?"
        className="min-h-0 flex-1 resize-none rounded-none border-0 px-6 pt-1 pb-6 leading-6 shadow-none focus-visible:ring-inset md:leading-6 dark:bg-transparent"
        defaultValue={initial}
        onChange={(event) => onChange(event.target.value)}
      />
    </section>
  )
}
