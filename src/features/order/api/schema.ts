import { z } from 'zod'
import { toMinorUnits } from '@/lib/money'

const paymentStatusSchema = z.enum(['paid', 'refunded'])

/** The order as the API sends it, with decimal prices. */
export const orderDtoSchema = z.object({
  orderId: z.string(),
  status: z.enum(['completed', 'partially_refunded', 'refunded']),
  country: z.string().regex(/^[A-Z]{2}$/),
  placedAt: z.iso.datetime(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  deliveryFee: z.number().nonnegative().nullish(),
  deliveryFeeStatus: paymentStatusSchema.nullish(),
  items: z.array(
    z.object({
      lineId: z.string(),
      name: z.string(),
      unitPrice: z.number().nonnegative(),
      units: z.array(
        z.object({
          unitId: z.string(),
          status: paymentStatusSchema,
          addons: z.array(
            z.object({
              addonId: z.string(),
              name: z.string(),
              unitPrice: z.number().nonnegative(),
              status: paymentStatusSchema,
            }),
          ),
        }),
      ),
    }),
  ),
})

export type OrderDto = z.infer<typeof orderDtoSchema>

/** The order as the app uses it: prices in minor units, and no delivery fee when there is none. */
export const orderSchema = orderDtoSchema.transform((dto) => ({
  orderId: dto.orderId,
  status: dto.status,
  country: dto.country,
  placedAt: dto.placedAt,
  currency: dto.currency,
  deliveryFee: dto.deliveryFee
    ? {
        price: toMinorUnits(dto.deliveryFee, dto.currency),
        status: dto.deliveryFeeStatus ?? ('paid' as const),
      }
    : null,
  items: dto.items.map((item) => ({
    lineId: item.lineId,
    name: item.name,
    price: toMinorUnits(item.unitPrice, dto.currency),
    units: item.units.map((unit) => ({
      unitId: unit.unitId,
      status: unit.status,
      addons: unit.addons.map((addon) => ({
        addonId: addon.addonId,
        name: addon.name,
        price: toMinorUnits(addon.unitPrice, dto.currency),
        status: addon.status,
      })),
    })),
  })),
}))

export type Order = z.infer<typeof orderSchema>
export type OrderItem = Order['items'][number]
export type OrderUnit = OrderItem['units'][number]
export type OrderAddon = OrderUnit['addons'][number]
export type OrderStatus = Order['status']
export type PaymentStatus = OrderUnit['status']
