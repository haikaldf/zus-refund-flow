import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { Button } from './Button'
import { useReturnFocus } from './useReturnFocus'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description: string
  children: ReactNode
  confirmLabel: string
  /** Keeps the dialog open and its buttons inactive, so staff always see how it ended. */
  isBusy: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before something that can't be undone. It can open on top of a modal. */
export function ConfirmDialog({
  open,
  title,
  description,
  children,
  confirmLabel,
  isBusy,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { rememberFocus, returnFocus } = useReturnFocus()

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && !isBusy && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 bg-ink/50" />
        <AlertDialog.Content
          onOpenAutoFocus={rememberFocus}
          onCloseAutoFocus={returnFocus}
          className="fixed top-1/2 left-1/2 w-[min(28rem,calc(100vw-2rem))] -translate-1/2 rounded-lg bg-white p-6 shadow-xl"
        >
          <AlertDialog.Title className="text-xl font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-muted">
            {description}
          </AlertDialog.Description>
          {children}
          <div className="mt-6 flex justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" isLoading={isBusy}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button onClick={onConfirm} isLoading={isBusy}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
