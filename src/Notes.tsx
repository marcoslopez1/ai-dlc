import { Textarea } from "@/components/ui/textarea"
import type { Module } from "./tracker"

export function Notes({ module, onChange }: { module: Module; onChange: (notes: string) => void }) {
  return (
    <section aria-label="Notes" className="flex w-92 shrink-0 flex-col border-l">
      <h2 className="px-6 pt-14 pb-2 text-base font-semibold">Notes</h2>
      <Textarea
        aria-label={`Notes for ${module.title}`}
        placeholder="What did you try? What worked?"
        className="min-h-0 flex-1 resize-none rounded-none border-0 px-6 pt-1 pb-6 leading-6 shadow-none focus-visible:ring-inset md:leading-6 dark:bg-transparent"
        value={module.notes}
        onChange={(event) => onChange(event.target.value)}
      />
    </section>
  )
}
