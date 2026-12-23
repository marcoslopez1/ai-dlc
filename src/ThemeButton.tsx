import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Theme } from "./storage"

type Props = { theme: Theme; onSwitch: () => void; className?: string }

export function ThemeButton({ theme, onSwitch, className }: Props) {
  const label = `Switch to ${theme === "dark" ? "light" : "dark"} mode`
  return (
    <Button variant="ghost" size="icon" className={className} aria-label={label} title={label} onClick={onSwitch}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  )
}
