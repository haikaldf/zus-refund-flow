import { Dialog } from 'radix-ui'
import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon } from './icons'
import { useReturnFocus } from './useReturnFocus'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description: string
  children: ReactNode
}

/**
 * Clicking outside does nothing, so a stray tap can't throw away what staff have entered.
 * Focus goes to the title on opening and again when it changes, which tells keyboard and screen
 * reader users that a new step has started.
 */
export function Modal({ open, onClose, title, description, children }: ModalProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const { rememberFocus, returnFocus } = useReturnFocus()
  const announcedTitle = useRef(title)

  useEffect(() => {
    if (announcedTitle.current === title) return
    announcedTitle.current = title
    titleRef.current?.focus()
  }, [title])

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-ink/50" />
        <Dialog.Content
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            rememberFocus()
            titleRef.current?.focus()
          }}
          onCloseAutoFocus={returnFocus}
          className="fixed top-1/2 left-1/2 flex max-h-[92dvh] w-[min(44rem,calc(100vw-2rem))] -translate-1/2 flex-col rounded-lg bg-white shadow-xl"
        >
          <header className="flex items-start gap-4 border-b border-line px-4 py-4 sm:px-6">
            <div className="flex-1">
              <Dialog.Title
                ref={titleRef}
                tabIndex={-1}
                className="text-xl font-semibold outline-none"
              >
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-muted">{description}</Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink"
            >
              <CloseIcon />
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The part that scrolls. The header and footer stay in view. */
export function ModalBody({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 [scrollbar-gutter:stable] overflow-y-auto px-4 py-4 sm:px-6">
      {children}
    </div>
  )
}

/** Reserves the same scrollbar space as the body, so amounts line up in one column. */
export function ModalFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="shrink-0 [scrollbar-gutter:stable] overflow-hidden border-t border-line px-4 py-4 sm:px-6">
      {children}
    </footer>
  )
}
