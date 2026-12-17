import type { Order } from '@/features/order/api/schema'

/** An `addonId` repeats across units, so it only identifies an add-on together with its unit. */
export type AddonRef = { unitId: string; addonId: string }

/**
 * What staff ticked. An add-on is listed only when it is refunded on its own: refunding a unit
 * already includes its add-ons.
 */
export type RefundSelection = {
  units: string[]
  addons: AddonRef[]
  deliveryFee: boolean
}

export const EMPTY_SELECTION: RefundSelection = { units: [], addons: [], deliveryFee: false }

const isSameAddon = (a: AddonRef, b: AddonRef) => a.unitId === b.unitId && a.addonId === b.addonId

export const hasUnit = (selection: RefundSelection, unitId: string) =>
  selection.units.includes(unitId)

export const hasAddon = (selection: RefundSelection, ref: AddonRef) =>
  selection.addons.some((addon) => isSameAddon(addon, ref))

/** Ticking a unit takes over its add-ons, so unticking it leaves nothing behind. */
export function toggleUnit(selection: RefundSelection, unitId: string): RefundSelection {
  if (hasUnit(selection, unitId)) {
    return { ...selection, units: selection.units.filter((id) => id !== unitId) }
  }
  return {
    ...selection,
    units: [...selection.units, unitId],
    addons: selection.addons.filter((addon) => addon.unitId !== unitId),
  }
}

export function toggleAddon(selection: RefundSelection, ref: AddonRef): RefundSelection {
  if (hasUnit(selection, ref.unitId)) return selection
  return {
    ...selection,
    addons: hasAddon(selection, ref)
      ? selection.addons.filter((addon) => !isSameAddon(addon, ref))
      : [...selection.addons, ref],
  }
}

export function toggleDeliveryFee(selection: RefundSelection): RefundSelection {
  return { ...selection, deliveryFee: !selection.deliveryFee }
}

/** Every item and add-on that can still be refunded. The delivery fee is a separate choice. */
export function selectAllItems(order: Order): Pick<RefundSelection, 'units' | 'addons'> {
  const units = order.items.flatMap((item) => item.units)
  return {
    units: units.filter((unit) => unit.status === 'paid').map((unit) => unit.unitId),
    addons: units
      .filter((unit) => unit.status === 'refunded')
      .flatMap(({ unitId, addons }) =>
        addons
          .filter((addon) => addon.status === 'paid')
          .map(({ addonId }) => ({ unitId, addonId })),
      ),
  }
}

/**
 * Drops anything that can no longer be refunded. The order can change while staff are choosing,
 * for example when a colleague refunds the same item.
 */
export function pruneSelection(order: Order, selection: RefundSelection): RefundSelection {
  const units = order.items.flatMap((item) => item.units)
  const refundableUnits = units.filter(
    (unit) => unit.status === 'paid' && hasUnit(selection, unit.unitId),
  )
  return {
    units: refundableUnits.map((unit) => unit.unitId),
    addons: units
      .filter((unit) => !refundableUnits.includes(unit))
      .flatMap(({ unitId, addons }) =>
        addons
          .filter(
            (addon) =>
              addon.status === 'paid' && hasAddon(selection, { unitId, addonId: addon.addonId }),
          )
          .map(({ addonId }) => ({ unitId, addonId })),
      ),
    deliveryFee: selection.deliveryFee && order.deliveryFee?.status === 'paid',
  }
}
