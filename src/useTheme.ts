import { useLayoutEffect, useState, useSyncExternalStore } from "react"
import { loadTheme, saveTheme, type Theme } from "./storage"

const systemDark = window.matchMedia("(prefers-color-scheme: dark)")

function onSystemChange(notify: () => void) {
  systemDark.addEventListener("change", notify)
  return () => systemDark.removeEventListener("change", notify)
}

/** The learner's chosen theme, or the system's until they choose one. */
export function useTheme() {
  const system: Theme = useSyncExternalStore(onSystemChange, () => systemDark.matches) ? "dark" : "light"
  const [chosen, setChosen] = useState(loadTheme)
  const theme = chosen ?? system

  // index.html does the same before the app starts, so that the wrong theme never shows.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    document.documentElement.style.colorScheme = theme
  }, [theme])

  const switchTheme = () => {
    const next = theme === "dark" ? "light" : "dark"
    setChosen(next)
    // If this fails, the choice still lasts until the page is closed.
    saveTheme(next)
  }
  return { theme, switchTheme }
}
