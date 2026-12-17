import { z } from 'zod'
import { orderDtoSchema, orderSchema } from '@/features/order/api/schema'
import { toMinorUnits } from '@/lib/money'
import type { RefundLine } from '../rules/calculation'

/** The refund endpoints' contract. Request amounts and response amounts are decimals. */

export const refundReasonSchema = z.enum([
  'wrong_item',
  'missing_item',
  'quality_issue',
  'late_delivery',
  'other',
])
export const refundChannelSchema = z.enum(['original_payment_method', 'in_app_credit'])

export type RefundReason = z.infer<typeof refundReasonSchema>
export type RefundChannel = z.infer<typeof refundChannelSchema>

const refundSelectionSchema = z.object({
  units: z.array(z.string()),
  addons: z.array(z.object({ unitId: z.string(), addonId: z.string() })),
  deliveryFee: z.boolean(),
})

export const quoteRequestSchema = z.object({ selection: refundSelectionSchema })

export const refundRequestSchema = z.object({
  selection: refundSelectionSchema,
  reason: refundReasonSchema,
  channel: refundChannelSchema,
  expectedAmount: z.number().positive(),
})

export type RefundRequestDto = z.infer<typeof refundRequestSchema>

export const quoteDtoSchema = z.object({
  currency: z.string(),
  lines: z.array(
    z.discriminatedUnion('type', [
      z.object({
        type: z.literal('unit'),
        unitId: z.string(),
        name: z.string(),
        amount: z.number(),
      }),
      z.object({
        type: z.literal('addon'),
        unitId: z.string(),
        addonId: z.string(),
        name: z.string(),
        itemName: z.string(),
        amount: z.number(),
      }),
      z.object({ type: z.literal('delivery_fee'), amount: z.number() }),
    ]),
  ),
  amount: z.number(),
})

export type QuoteDto = z.infer<typeof quoteDtoSchema>

export const quoteSchema = quoteDtoSchema.transform(({ currency, lines, amount }) => ({
  currency,
  lines: lines.map((line): RefundLine => ({
    ...line,
    amount: toMinorUnits(line.amount, currency),
  })),
  amount: toMinorUnits(amount, currency),
}))

export type RefundQuote = z.infer<typeof quoteSchema>

const refundResultFields = { refundId: z.string(), currency: z.string(), amount: z.number() }

export const refundResultDtoSchema = z.object({ ...refundResultFields, order: orderDtoSchema })

export type RefundResultDto = z.infer<typeof refundResultDtoSchema>

export const refundResultSchema = z
  .object({ ...refundResultFields, order: orderSchema })
  .transform((dto) => ({ ...dto, amount: toMinorUnits(dto.amount, dto.currency) }))

export type RefundResult = z.infer<typeof refundResultSchema>
