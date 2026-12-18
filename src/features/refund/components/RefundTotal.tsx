import { Badge } from '@/components/ui/Badge'
import type { Order } from '@/features/order/api/schema'
import { formatMoney } from '@/lib/money'

type RefundTotalProps = {
  order: Order
  amount: number
  isFullRefund: boolean
  includesDeliveryFee: boolean
}

/** Sits in the same right-hand column as the prices above it, like the total on a receipt. */
export function RefundTotal({
  order,
  amount,
  isFullRefund,
  includesDeliveryFee,
}: RefundTotalProps) {
  const keepsDeliveryFee = order.deliveryFee?.status === 'paid' && !includesDeliveryFee

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
      <p className="text-lg font-semibold">Refund total</p>
      {isFullRefund && (
        <>
          <Badge tone="warning">Full refund</Badge>
          {keepsDeliveryFee && (
            <span className="text-sm text-muted">Delivery fee not included</span>
          )}
        </>
      )}
      <p className="ml-auto text-2xl font-semibold tabular-nums">{formatMoney(amount, order)}</p>
    </div>
  )
}
