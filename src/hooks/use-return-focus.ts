import { useRef } from "react"

/**
 * For dialogs that open without the dialog library's own trigger, which is the only button it gives focus back to.
 * Pass both to the dialog's content.
 */
export function useReturnFocus() {
  const opener = useRef<Element>(null)

  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      if (opener.current instanceof HTMLElement) opener.current.focus()
    },
  }
}
