import type { Order } from '@/features/order/api/schema'
import {
  hasAddon,
  hasUnit,
  pruneSelection,
  selectAllItems,
  type RefundSelection,
} from './selection'

/** One charge being paid back. Amounts are minor units. */
export type RefundLine =
  | { type: 'unit'; unitId: string; name: string; amount: number }
  | {
      type: 'addon'
      unitId: string
      addonId: string
      name: string
      itemName: string
      amount: number
    }
  | { type: 'delivery_fee'; amount: number }

/**
 * Applies the refund rules to what staff ticked:
 * - anything already refunded is left out
 * - a unit brings every add-on on it that is still paid
 * - an add-on can be refunded alone, even when its unit was refunded earlier
 */
export function resolveSelection(order: Order, selection: RefundSelection): RefundLine[] {
  const refundable = pruneSelection(order, selection)

  const lines = order.items.flatMap((item) =>
    item.units.flatMap((unit): RefundLine[] => {
      const { unitId } = unit
      const unitSelected = hasUnit(refundable, unitId)
      const addons = unit.addons.filter(
        ({ addonId, status }) =>
          status === 'paid' && (unitSelected || hasAddon(refundable, { unitId, addonId })),
      )
      return [
        ...(unitSelected
          ? [{ type: 'unit' as const, unitId, name: item.name, amount: item.price }]
          : []),
        ...addons.map(({ addonId, name, price }) => ({
          type: 'addon' as const,
          unitId,
          addonId,
          name,
          itemName: item.name,
          amount: price,
        })),
      ]
    }),
  )

  return refundable.deliveryFee && order.deliveryFee
    ? [...lines, { type: 'delivery_fee', amount: order.deliveryFee.price }]
    : lines
}

export const refundTotal = (lines: RefundLine[]) =>
  lines.reduce((total, line) => total + line.amount, 0)

/** How much of what can still be refunded is selected. The delivery fee does not count. */
export function itemCoverage(order: Order, selection: RefundSelection): 'none' | 'some' | 'all' {
  const selected = resolveSelection(order, { ...selection, deliveryFee: false }).length
  if (selected === 0) return 'none'
  const refundable = resolveSelection(order, { ...selectAllItems(order), deliveryFee: false })
  return selected === refundable.length ? 'all' : 'some'
}
