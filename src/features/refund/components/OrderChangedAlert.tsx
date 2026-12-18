import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import type { OrderReload } from '../hooks/useRefundSteps'

type OrderChangedAlertProps = { reload: Exclude<OrderReload, 'none'>; onReload: () => void }

/** Tells staff why they are back in step 1. */
export function OrderChangedAlert({ reload, onReload }: OrderChangedAlertProps) {
  if (reload === 'failed') {
    return (
      <Alert
        tone="danger"
        title="This order changed, but the latest version couldn’t be loaded"
        action={
          <Button variant="secondary" onClick={onReload}>
            Try again
          </Button>
        }
      >
        Load it again to continue with this refund.
      </Alert>
    )
  }
  return (
    <Alert tone="warning" title="This order changed while you were working on it">
      {reload === 'loading'
        ? 'Loading the latest version…'
        : 'You’re now seeing the latest version. Check your selection before you continue.'}
    </Alert>
  )
}
