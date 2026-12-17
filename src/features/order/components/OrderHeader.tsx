import type { ReactNode } from 'react'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { formatOrderTime } from '@/lib/date'
import type { Order, OrderStatus } from '../api/schema'

const STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  completed: { label: 'Completed', tone: 'success' },
  partially_refunded: { label: 'Partially refunded', tone: 'warning' },
  refunded: { label: 'Refunded', tone: 'neutral' },
}

type OrderHeaderProps = {
  order: Order
  /** What staff can do with the order, shown on the right. The page decides what that is. */
  action?: ReactNode
}

export function OrderHeader({ order, action }: OrderHeaderProps) {
  const status = STATUS[order.status]

  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">Order {order.orderId}</h1>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <p className="mt-1 text-muted">Placed {formatOrderTime(order.placedAt, order.country)}</p>
      </div>
      <div className="text-right">{action}</div>
    </header>
  )
}
