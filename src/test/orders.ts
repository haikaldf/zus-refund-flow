import { orderDtoSchema, orderSchema, type Order, type OrderDto } from '@/features/order/api/schema'
import orderJson from '@/mocks/order.json'

/** A fresh copy of the sample order, optionally changed first, so tests can't affect each other. */
export function sampleOrderDto(change?: (dto: OrderDto) => void): OrderDto {
  const dto = orderDtoSchema.parse(structuredClone(orderJson))
  change?.(dto)
  return dto
}

export function sampleOrder(change?: (dto: OrderDto) => void): Order {
  return orderSchema.parse(sampleOrderDto(change))
}

export function findUnit(dto: OrderDto, unitId: string) {
  const unit = dto.items.flatMap((item) => item.units).find((unit) => unit.unitId === unitId)
  if (!unit) throw new Error(`No unit ${unitId} in the sample order`)
  return unit
}

export function findAddon(dto: OrderDto, unitId: string, addonId: string) {
  const addon = findUnit(dto, unitId).addons.find((addon) => addon.addonId === addonId)
  if (!addon) throw new Error(`No add-on ${addonId} on ${unitId} in the sample order`)
  return addon
}
