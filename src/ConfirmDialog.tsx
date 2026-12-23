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
  /** Focus returns to where it was, unless this moves it and prevents that. */
  onCloseAutoFocus?: (event: Event) => void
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
  onCloseAutoFocus,
}: Props) {
  const returnFocus = useReturnFocus()

  return (
    <AlertDialog open={open} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent
        className="gap-6 rounded-xl bg-popover sm:max-w-[480px]"
        onOpenAutoFocus={returnFocus.onOpenAutoFocus}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (!event.defaultPrevented) returnFocus.onCloseAutoFocus(event)
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription>{children}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: destructive ? "destructive" : "default" })}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
