import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { buttonVariants } from "@/components/ui/button"
import { useReturnFocus } from "@/hooks/use-return-focus"

type Props = {
  open: boolean
  title: string
  /** What the learner should know before confirming. */
  children: React.ReactNode
  cancelLabel?: string
  confirmLabel: string
  destructive?: boolean
  onClose: () => void
  onConfirm: () => void
  /** The dialog has gone and focus is back where it was, so this can move it. */
  onClosed?: () => void
}

/** Focuses Cancel first and closes with Escape. */
export function ConfirmDialog({
  open,
  title,
  children,
  cancelLabel = "Cancel",
  confirmLabel,
  destructive = false,
  onClose,
  onConfirm,
  onClosed,
}: Props) {
  const returnFocus = useReturnFocus()

  return (
    <AlertDialog open={open} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent
        className="flex max-h-[calc(100svh-2rem)] flex-col gap-6 rounded-xl bg-popover sm:max-w-[480px]"
        onOpenAutoFocus={returnFocus.onOpenAutoFocus}
        onCloseAutoFocus={(event) => {
          returnFocus.onCloseAutoFocus(event)
          onClosed?.()
        }}
      >
        {/* With a very long title, the buttons stay in view. */}
        <AlertDialogHeader className="min-h-0 overflow-y-auto">
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: destructive ? "destructive" : "default" })}
            // The dialog stays a moment while it closes, and a double-click would confirm twice.
            onClick={() => open && onConfirm()}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
