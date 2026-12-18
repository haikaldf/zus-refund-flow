import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { formatMoney } from '@/lib/money'
import { CHANNEL_LABELS, type CompletedRefund } from '../details'

type RefundSuccessAlertProps = {
  refund: CompletedRefund
  country: string
  onDismiss: () => void
}

export function RefundSuccessAlert({ refund, country, onDismiss }: RefundSuccessAlertProps) {
  const { amount, currency, channel } = refund

  return (
    <Alert
      tone="success"
      title={`${formatMoney(amount, { currency, country })} refunded`}
      action={
        <Button variant="secondary" onClick={onDismiss}>
          Dismiss
        </Button>
      }
    >
      Sent to: {CHANNEL_LABELS[channel].toLowerCase()}
    </Alert>
  )
}
