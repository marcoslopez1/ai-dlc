import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useReturnFocus } from "@/hooks/use-return-focus"

type BarProps = {
  /** How much of the course is Done. */
  summary: string
  onOpenMenu: () => void
  /** The theme button, which is in the sidebar on wider screens. */
  children: React.ReactNode
}

/** Stays at the top on a phone, where the sidebar is hidden. */
export function PhoneBar({ summary, onOpenMenu, children }: BarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-2">
      <Button variant="ghost" size="icon" aria-label="Open menu" title="Open menu" onClick={onOpenMenu}>
        <Menu />
      </Button>
      <span className="flex-1 font-semibold">Course Tracker</span>
      <span className="text-sm text-muted-foreground">{summary}</span>
      {children}
    </header>
  )
}

type MenuProps = { open: boolean; onClose: () => void; children: React.ReactNode }

/** Holds the sidebar on a phone. */
export function PhoneMenu({ open, onClose, children }: MenuProps) {
  const returnFocus = useReturnFocus()

  return (
    <Sheet open={open} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="left"
        showCloseButton={false}
        aria-describedby={undefined}
        className="w-75 max-w-[85vw] gap-0"
        {...returnFocus}
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  )
}
