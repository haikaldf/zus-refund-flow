import { formatMoney } from '@/lib/money'
import type { Order } from '../api/schema'
import { unitPosition } from '../rules/units'
import { ChargeRow, type RowControl } from './ChargeRow'

/** A row is a unit, or one add-on on that unit. */
export type RowRef = { unitId: string; addonId?: string }

type OrderItemListProps = {
  order: Order
  /** Adds a checkbox to every row. Without it the list is read-only. */
  getControl?: (row: RowRef) => RowControl
}

/** One row per unit, with that unit's own add-ons under it. */
export function OrderItemList({ order, getControl }: OrderItemListProps) {
  return (
    <ul className="divide-y divide-line" aria-label="Items">
      {order.items.flatMap((item) =>
        item.units.map(({ unitId, status, addons }) => {
          const position = unitPosition(item, unitId)
          const fullName = position ? `${item.name} ${position}` : item.name
          return (
            <li key={unitId} className="py-1.5">
              <ChargeRow
                name={item.name}
                detail={position}
                price={formatMoney(item.price, order)}
                status={status}
                control={getControl?.({ unitId })}
              />
              {addons.length > 0 && (
                <ul className="pl-8" aria-label={`Add-ons for ${fullName}`}>
                  {addons.map((addon) => (
                    <li key={addon.addonId}>
                      <ChargeRow
                        name={addon.name}
                        belongsTo={fullName}
                        price={formatMoney(addon.price, order)}
                        status={addon.status}
                        control={getControl?.({ unitId, addonId: addon.addonId })}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        }),
      )}
    </ul>
  )
}
