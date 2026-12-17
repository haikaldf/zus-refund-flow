import type { Order, PaymentStatus } from '../api/schema'

type Charge = { price: number; status: PaymentStatus }

function orderCharges(order: Order): Charge[] {
  const charges: Charge[] = order.items.flatMap((item) =>
    item.units.flatMap((unit) => [{ price: item.price, status: unit.status }, ...unit.addons]),
  )
  return order.deliveryFee ? [...charges, order.deliveryFee] : charges
}

const sum = (charges: Charge[]) => charges.reduce((total, charge) => total + charge.price, 0)

/** `refundable` includes the delivery fee, so it is the most that can still be paid back. */
export function orderTotals(order: Order) {
  const charges = orderCharges(order)
  const total = sum(charges)
  const refunded = sum(charges.filter((charge) => charge.status === 'refunded'))
  return { total, refunded, refundable: total - refunded }
}
