import { ConfirmDialog } from "./ConfirmDialog"

type Props = { open: boolean; onKeepEditing: () => void; onLeave: () => void; onClosed: () => void }

export function UnsavedChangesDialog({ open, onKeepEditing, onLeave, onClosed }: Props) {
  return (
    <ConfirmDialog
      open={open}
      title="Leave without saving?"
      cancelLabel="Keep editing"
      confirmLabel="Leave without saving"
      destructive
      onClose={onKeepEditing}
      onConfirm={onLeave}
      onClosed={onClosed}
    >
      Your changes to this Module will be lost.
    </ConfirmDialog>
  )
}
