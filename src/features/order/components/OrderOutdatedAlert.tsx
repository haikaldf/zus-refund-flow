import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { describeError } from '@/lib/http'

type OrderOutdatedAlertProps = { error: Error; isReloading: boolean; onReload: () => void }

/** Shown above an order that loaded before, when getting its latest version failed. */
export function OrderOutdatedAlert({ error, isReloading, onReload }: OrderOutdatedAlertProps) {
  return (
    <Alert
      tone="warning"
      title="This order may be out of date"
      action={
        <Button variant="secondary" onClick={onReload} isLoading={isReloading}>
          Try again
        </Button>
      }
    >
      The latest version couldn’t be loaded. {describeError(error)}
    </Alert>
  )
}
