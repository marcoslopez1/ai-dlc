import { useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { Module } from "./tracker"

type Props = { module: Module; onChange: (notes: string) => void; className?: string }

/** Give it the Module's ID as its key: it reads the Module's Notes only when it first shows. */
export function Notes({ module, onChange, className }: Props) {
  // After that the browser holds them. If React set them on every key, undo would go back one letter at a time.
  const [initial] = useState(module.notes)

  return (
    <Textarea
      aria-label={`Notes for ${module.title}`}
      placeholder="What did you try? What worked?"
      className={cn(
        "min-h-0 flex-1 resize-none rounded-none border-0 px-6 pt-1 pb-6 leading-6 shadow-none focus-visible:ring-inset md:leading-6 dark:bg-transparent",
        className
      )}
      defaultValue={initial}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
