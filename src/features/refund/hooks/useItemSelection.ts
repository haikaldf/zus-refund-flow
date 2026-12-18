import type { Order } from '@/features/order/api/schema'
import type { RowControl } from '@/features/order/components/ChargeRow'
import type { RowRef } from '@/features/order/components/OrderItemList'
import { itemCoverage, refundTotal, resolveSelection } from '../rules/calculation'
import {
  hasAddon,
  hasUnit,
  pruneSelection,
  selectAllItems,
  toggleAddon,
  toggleDeliveryFee,
  toggleUnit,
  type RefundSelection,
} from '../rules/selection'
import { useRefundFlow } from '../store'

/** What is ticked in step 1, what it adds up to, and how each checkbox changes it. */
export function useItemSelection(order: Order) {
  const { selection: ticked, updateSelection } = useRefundFlow()
  // The order may have changed since something was ticked, so only what still counts is shown.
  const selection = pruneSelection(order, ticked)
  const coverage = itemCoverage(order, selection)
  const allItems = selectAllItems(order)
  const lines = resolveSelection(order, selection)
  const amount = refundTotal(lines)

  /** Changes what is shown, not the raw selection, which may still hold items refunded since. */
  const update = (change: (shown: RefundSelection) => RefundSelection) =>
    updateSelection((current) => change(pruneSelection(order, current)))

  function rowControl({ unitId, addonId }: RowRef): RowControl {
    const unitTicked = hasUnit(selection, unitId)
    if (!addonId) {
      return {
        checked: unitTicked,
        onToggle: () => update((shown) => toggleUnit(shown, unitId)),
      }
    }
    const ref = { unitId, addonId }
    return {
      checked: unitTicked || hasAddon(selection, ref),
      onToggle: () => update((shown) => toggleAddon(shown, ref)),
      lockedReason: unitTicked ? 'Included with item' : undefined,
    }
  }

  const deliveryControl: RowControl = {
    checked: selection.deliveryFee,
    onToggle: () => update(toggleDeliveryFee),
  }

  function toggleAll() {
    const items = coverage === 'all' ? { units: [], addons: [] } : allItems
    update((shown) => ({ ...shown, ...items }))
  }

  return {
    coverage,
    amount,
    includesDeliveryFee: selection.deliveryFee,
    hasOnlyFreeItems: lines.length > 0 && amount === 0,
    hasNothingToSelect: allItems.units.length + allItems.addons.length === 0,
    rowControl,
    deliveryControl,
    toggleAll,
  }
}
