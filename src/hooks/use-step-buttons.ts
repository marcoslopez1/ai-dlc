import { useEffect, useRef } from "react"

/**
 * For a pair of buttons that step back and forward and are disabled at the ends. The button that was pressed would
 * lose the focus there, so the other one takes it.
 */
export function useStepButtons(atStart: boolean, atEnd: boolean) {
  const back = useRef<HTMLButtonElement>(null)
  const forward = useRef<HTMLButtonElement>(null)
  const pressed = useRef<"back" | "forward">(undefined)

  // After every render, so that an old press never moves the focus later.
  useEffect(() => {
    if (atStart && pressed.current === "back") forward.current?.focus()
    if (atEnd && pressed.current === "forward") back.current?.focus()
    pressed.current = undefined
  })

  return { back, forward, pressed }
}
