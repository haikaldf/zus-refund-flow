import type { OrderDto } from '@/features/order/api/schema'
import type { QuoteDto, RefundRequestDto } from '@/features/refund/api/schema'
import { toDecimal, toMinorUnits } from '@/lib/money'
import { ApiFault } from './apiFault'

/**
 * The mock backend's own pricing. It deliberately doesn't use the app's refund calculation: a real
 * backend would be separate code, and a test checks that the two agree.
 */

type Selection = RefundRequestDto['selection']
type QuoteLine = QuoteDto['lines'][number]

function assertRefundable(status: 'paid' | 'refunded' | null | undefined, what: string) {
  if (!status) throw new ApiFault(422, 'INVALID_SELECTION', `${what} is not on this order.`)
  if (status === 'refunded') {
    throw new ApiFault(409, 'ALREADY_REFUNDED', `${what} was already refunded.`)
  }
}

export function quoteRefund(order: OrderDto, selection: Selection): QuoteDto {
  const units = order.items.flatMap((item) => item.units)

  for (const unitId of selection.units) {
    assertRefundable(units.find((unit) => unit.unitId === unitId)?.status, `Unit ${unitId}`)
  }
  for (const { unitId, addonId } of selection.addons) {
    const addon = units
      .find((unit) => unit.unitId === unitId)
      ?.addons.find((candidate) => candidate.addonId === addonId)
    assertRefundable(addon?.status, `Add-on ${addonId} on ${unitId}`)
  }
  if (selection.deliveryFee) {
    assertRefundable(order.deliveryFee ? (order.deliveryFeeStatus ?? 'paid') : null, 'Delivery fee')
  }

  const lines: QuoteLine[] = []
  for (const item of order.items) {
    for (const { unitId, addons } of item.units) {
      const wholeUnit = selection.units.includes(unitId)
      if (wholeUnit) lines.push({ type: 'unit', unitId, name: item.name, amount: item.unitPrice })
      for (const { addonId, name, unitPrice, status } of addons) {
        const chosen = selection.addons.some(
          (addon) => addon.unitId === unitId && addon.addonId === addonId,
        )
        if (status === 'paid' && (wholeUnit || chosen)) {
          lines.push({
            type: 'addon',
            unitId,
            addonId,
            name,
            itemName: item.name,
            amount: unitPrice,
          })
        }
      }
    }
  }
  if (selection.deliveryFee && order.deliveryFee) {
    lines.push({ type: 'delivery_fee', amount: order.deliveryFee })
  }
  if (lines.length === 0) throw new ApiFault(422, 'INVALID_SELECTION', 'Nothing was selected.')

  const total = lines.reduce((sum, line) => sum + toMinorUnits(line.amount, order.currency), 0)
  return { currency: order.currency, lines, amount: toDecimal(total, order.currency) }
}

/** Returns the order as it stands after paying back these lines. */
export function applyRefund(order: OrderDto, lines: QuoteLine[]): OrderDto {
  const next = structuredClone(order)
  const units = next.items.flatMap((item) => item.units)

  for (const line of lines) {
    if (line.type === 'delivery_fee') {
      next.deliveryFeeStatus = 'refunded'
      continue
    }
    const unit = units.find(({ unitId }) => unitId === line.unitId)
    const charge =
      line.type === 'unit' ? unit : unit?.addons.find(({ addonId }) => addonId === line.addonId)
    if (charge) charge.status = 'refunded'
  }

  const itemCharges = units.flatMap((unit) => [unit, ...unit.addons])
  next.status = itemCharges.every(({ status }) => status === 'refunded')
    ? 'refunded'
    : 'partially_refunded'
  return next
}
