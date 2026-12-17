import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ApiError, describeError } from '@/lib/http'

type OrderLoadErrorProps = { orderId: string; error: Error; onRetry: () => void }

/** Shown instead of the order when there is nothing to show yet. */
export function OrderLoadError({ orderId, error, onRetry }: OrderLoadErrorProps) {
  if (error instanceof ApiError && error.code === 'ORDER_NOT_FOUND') {
    return (
      <Alert tone="danger" title={`Order ${orderId} doesn’t exist`}>
        Check the order number.
      </Alert>
    )
  }
  return (
    <Alert
      tone="danger"
      title="The order couldn’t be loaded"
      action={
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {describeError(error)}
    </Alert>
  )
}
