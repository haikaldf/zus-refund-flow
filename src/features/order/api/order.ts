import { queryOptions } from '@tanstack/react-query'
import { http } from '@/lib/http'
import { orderSchema, type Order } from './schema'

async function fetchOrder(orderId: string): Promise<Order> {
  const { data } = await http.get<unknown>(`/orders/${encodeURIComponent(orderId)}`)
  return orderSchema.parse(data)
}

export const orderQuery = (orderId: string) =>
  queryOptions({ queryKey: ['orders', orderId], queryFn: () => fetchOrder(orderId) })
