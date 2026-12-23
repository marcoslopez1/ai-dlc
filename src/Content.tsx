import { useMemo } from "react"
import { contentToShow } from "./contentFormats"

/** Cleans the Content again before showing it, because stored data could hold anything. */
export function Content({ html }: { html: string }) {
  const clean = useMemo(() => contentToShow(html), [html])
  return <div className="content" dangerouslySetInnerHTML={{ __html: clean }} />
}
