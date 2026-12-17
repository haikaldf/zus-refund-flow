import { Badge } from '@/components/ui/Badge'
import { formatMoney } from '@/lib/money'
import type { Order } from '../api/schema'
import { orderTotals } from '../rules/totals'

export function OrderTotals({ order }: { order: Order }) {
  const { total, refunded, refundable } = orderTotals(order)
  const { deliveryFee } = order

  return (
    <dl className="space-y-2 border-t border-line pt-4">
      {deliveryFee && (
        <div className="flex items-center gap-3">
          <dt className="flex-1">Delivery fee</dt>
          {deliveryFee.status === 'refunded' && (
            <dd>
              <Badge>Refunded</Badge>
            </dd>
          )}
          <dd
            className={`w-24 text-right tabular-nums ${deliveryFee.status === 'refunded' ? 'text-muted line-through' : ''}`}
          >
            {formatMoney(deliveryFee.price, order)}
          </dd>
        </div>
      )}
      <div className="flex gap-3 text-lg font-semibold">
        <dt className="flex-1">Order total</dt>
        <dd className="text-right tabular-nums">{formatMoney(total, order)}</dd>
      </div>
      <div className="flex gap-3 text-muted">
        <dt className="flex-1">Refunded so far</dt>
        <dd className="text-right tabular-nums">{formatMoney(refunded, order)}</dd>
      </div>
      <div className="flex gap-3 text-muted">
        <dt className="flex-1">Can still be refunded</dt>
        <dd className="text-right tabular-nums">{formatMoney(refundable, order)}</dd>
      </div>
    </dl>
  )
}
