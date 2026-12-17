import type { OrderItem } from '../api/schema'

/** Tells identical units of one item apart, e.g. "1 of 2". A single unit needs no position. */
export function unitPosition(item: OrderItem, unitId: string): string | undefined {
  if (item.units.length < 2) return undefined
  const index = item.units.findIndex((unit) => unit.unitId === unitId)
  return `${index + 1} of ${item.units.length}`
}
