import { useRef } from 'react'

/**
 * Radix returns focus to a dialog's own Trigger when it closes. Dialogs opened from state have no
 * Trigger, so this remembers what had focus and returns to it.
 */
export function useReturnFocus() {
  const openedFrom = useRef<Element>(null)

  return {
    rememberFocus: () => {
      openedFrom.current = document.activeElement
    },
    returnFocus: (event: Event) => {
      event.preventDefault()
      if (openedFrom.current instanceof HTMLElement) openedFrom.current.focus()
    },
  }
}
