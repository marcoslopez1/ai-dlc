import { useSyncExternalStore } from "react"

/** Below Tailwind's `md`, where its `max-md:` styles apply: the sidebar is behind a menu button. */
export const useIsMobile = () => useMediaQuery("(width < 48rem)")

/** Content and Notes don't fit side by side. */
export const useIsNarrow = () => useMediaQuery("(width < 1100px)")

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches
  )
}
