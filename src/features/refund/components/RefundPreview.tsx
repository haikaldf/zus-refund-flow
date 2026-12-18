import type { Order } from '@/features/order/api/schema'
import { ChargeRow } from '@/features/order/components/ChargeRow'
import { unitPosition } from '@/features/order/rules/units'
import { formatMoney } from '@/lib/money'
import type { RefundLine } from '../rules/calculation'

/** Read-only list of what will be refunded, as the backend quoted it. */
export function RefundPreview({ order, lines }: { order: Order; lines: RefundLine[] }) {
  const refundedUnits = new Set(
    lines.flatMap((line) => (line.type === 'unit' ? [line.unitId] : [])),
  )

  function positionOf(unitId: string) {
    const item = order.items.find(({ units }) => units.some((unit) => unit.unitId === unitId))
    return item && unitPosition(item, unitId)
  }

  function describe(line: RefundLine) {
    if (line.type === 'delivery_fee') return { key: 'delivery', name: 'Delivery fee' }
    const position = positionOf(line.unitId)
    if (line.type === 'unit') return { key: line.unitId, name: line.name, detail: position }

    const key = `${line.unitId}/${line.addonId}`
    // Under its own drink an add-on speaks for itself. Alone, it has to say where it came from.
    if (refundedUnits.has(line.unitId)) return { key, name: line.name, nested: true }
    return {
      key,
      name: line.name,
      detail: `add-on only, from ${line.itemName}${position ? ` ${position}` : ''}`,
    }
  }

  return (
    <ul aria-label="Items to refund">
      {lines.map((line) => {
        const { key, name, detail, nested } = describe(line)
        return (
          <li key={key} className={nested ? 'pl-8' : ''}>
            <ChargeRow name={name} detail={detail} price={formatMoney(line.amount, order)} />
          </li>
        )
      })}
    </ul>
  )
}
