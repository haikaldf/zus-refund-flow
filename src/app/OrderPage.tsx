import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { orderQuery } from '@/features/order/api/order'
import type { Order } from '@/features/order/api/schema'
import { OrderHeader } from '@/features/order/components/OrderHeader'
import { OrderItemList } from '@/features/order/components/OrderItemList'
import { OrderLoadError } from '@/features/order/components/OrderLoadError'
import { OrderOutdatedAlert } from '@/features/order/components/OrderOutdatedAlert'
import { OrderSkeleton } from '@/features/order/components/OrderSkeleton'
import { OrderTotals } from '@/features/order/components/OrderTotals'
import { orderTotals } from '@/features/order/rules/totals'
import { RefundModal } from '@/features/refund/components/RefundModal'
import { RefundSuccessAlert } from '@/features/refund/components/RefundSuccessAlert'
import type { CompletedRefund } from '@/features/refund/details'
import { useRefundFlow } from '@/features/refund/store'

/** Loads the order and decides which state of the page to show. */
export function OrderPage({ orderId }: { orderId: string }) {
  const { data: order, error, isFetching, refetch } = useQuery(orderQuery(orderId))
  const reload = () => void refetch()

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {order ? (
        <>
          {error && (
            <div className="mb-6">
              <OrderOutdatedAlert error={error} isReloading={isFetching} onReload={reload} />
            </div>
          )}
          <OrderWithRefund order={order} />
        </>
      ) : error && !isFetching ? (
        <OrderLoadError orderId={orderId} error={error} onRetry={reload} />
      ) : (
        <OrderSkeleton />
      )}
    </main>
  )
}

/** Puts the order and the refund flow together. Neither feature knows about this page. */
function OrderWithRefund({ order }: { order: Order }) {
  const openRefund = useRefundFlow((state) => state.open)
  const [lastRefund, setLastRefund] = useState<CompletedRefund | null>(null)
  const nothingLeft = orderTotals(order).refundable === 0

  function startRefund() {
    setLastRefund(null)
    openRefund()
  }

  return (
    <>
      <OrderHeader
        order={order}
        action={
          <>
            <Button onClick={startRefund} disabled={nothingLeft}>
              Refund
            </Button>
            {nothingLeft && <p className="mt-1 text-sm text-muted">Nothing left to refund</p>}
          </>
        }
      />

      {lastRefund && (
        <div className="mb-6">
          <RefundSuccessAlert
            refund={lastRefund}
            country={order.country}
            onDismiss={() => setLastRefund(null)}
          />
        </div>
      )}

      <section className="rounded-lg border border-line bg-white px-4 py-4 sm:px-6">
        <h2 className="text-lg font-semibold">Items</h2>
        <OrderItemList order={order} />
        <OrderTotals order={order} />
      </section>

      <RefundModal order={order} onRefunded={setLastRefund} />
    </>
  )
}
