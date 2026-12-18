import { Alert } from '@/components/ui/Alert'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { describeError } from '@/lib/http'
import { CHANNEL_LABELS, REASON_LABELS, type RefundDetails } from '../details'

type ConfirmRefundDialogProps = {
  /** Already formatted, e.g. "RM 15.90". */
  amount: string
  /** What will be submitted. The dialog is open while this is set. */
  details: RefundDetails | null
  isSubmitting: boolean
  error: Error | null
  onConfirm: (details: RefundDetails) => void
  onCancel: () => void
}

export function ConfirmRefundDialog({
  amount,
  details,
  isSubmitting,
  error,
  onConfirm,
  onCancel,
}: ConfirmRefundDialogProps) {
  if (!details) return null

  return (
    <ConfirmDialog
      open
      title={`Refund ${amount}?`}
      description="Check the details before you confirm."
      confirmLabel={isSubmitting ? 'Refunding…' : error ? 'Try again' : 'Confirm refund'}
      isBusy={isSubmitting}
      onConfirm={() => onConfirm(details)}
      onCancel={onCancel}
    >
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="text-muted">Refund to</dt>
        <dd>{CHANNEL_LABELS[details.channel]}</dd>
        <dt className="text-muted">Reason</dt>
        <dd>{REASON_LABELS[details.reason]}</dd>
      </dl>
      {error && !isSubmitting && (
        <div className="mt-4">
          <Alert tone="danger" title="The refund couldn’t be confirmed">
            {describeError(error)} It’s safe to try again: the customer won’t be refunded twice.
          </Alert>
        </div>
      )}
    </ConfirmDialog>
  )
}
