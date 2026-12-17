import { useQuery } from '@tanstack/react-query'
import { orderQuery } from '@/features/order/api/order'
import { OrderHeader } from '@/features/order/components/OrderHeader'
import { OrderItemList } from '@/features/order/components/OrderItemList'
import { OrderLoadError } from '@/features/order/components/OrderLoadError'
import { OrderOutdatedAlert } from '@/features/order/components/OrderOutdatedAlert'
import { OrderSkeleton } from '@/features/order/components/OrderSkeleton'
import { OrderTotals } from '@/features/order/components/OrderTotals'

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
          <OrderHeader order={order} />
          <section className="rounded-lg border border-line bg-white px-4 py-4 sm:px-6">
            <h2 className="text-lg font-semibold">Items</h2>
            <OrderItemList order={order} />
            <OrderTotals order={order} />
          </section>
        </>
      ) : error && !isFetching ? (
        <OrderLoadError orderId={orderId} error={error} onRetry={reload} />
      ) : (
        <OrderSkeleton />
      )}
    </main>
  )
}
