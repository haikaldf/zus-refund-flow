import { z } from 'zod'
import { orderDtoSchema, type OrderDto } from '@/features/order/api/schema'
import {
  refundResultDtoSchema,
  type RefundRequestDto,
  type RefundResultDto,
} from '@/features/refund/api/schema'
import { toMinorUnits } from '@/lib/money'
import { ApiFault } from './apiFault'
import orderJson from './order.json'
import { applyRefund, quoteRefund } from './pricing'

/** Kept in sessionStorage so a refund survives a page refresh, as it would with a real backend. */
const STORAGE_KEY = 'mock-api'

const stateSchema = z.object({
  order: orderDtoSchema,
  /** Finished refunds by idempotency key, so a repeated request gets its first answer again. */
  refunds: z.record(z.string(), z.object({ request: z.string(), result: refundResultDtoSchema })),
})

type State = z.infer<typeof stateSchema>

function load(): State {
  const stored = sessionStorage.getItem(STORAGE_KEY)
  return stored
    ? stateSchema.parse(JSON.parse(stored))
    : { order: orderDtoSchema.parse(orderJson), refunds: {} }
}

const save = (state: State) => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))

export const resetDb = () => sessionStorage.removeItem(STORAGE_KEY)

export function getOrder(orderId: string): OrderDto {
  const { order } = load()
  if (order.orderId !== orderId) {
    throw new ApiFault(404, 'ORDER_NOT_FOUND', `Order ${orderId} does not exist.`)
  }
  return order
}

export function createRefund(
  orderId: string,
  idempotencyKey: string,
  request: RefundRequestDto,
): RefundResultDto {
  const order = getOrder(orderId)
  const { refunds } = load()
  const requestBody = JSON.stringify(request)

  const previous = refunds[idempotencyKey]
  if (previous) {
    if (previous.request !== requestBody) {
      throw new ApiFault(422, 'IDEMPOTENCY_KEY_REUSED', 'This key belongs to another refund.')
    }
    return previous.result
  }

  const { amount, currency, lines } = quoteRefund(order, request.selection)
  if (toMinorUnits(amount, currency) !== toMinorUnits(request.expectedAmount, currency)) {
    throw new ApiFault(409, 'AMOUNT_MISMATCH', `The refund is now ${currency} ${amount}.`)
  }

  const result: RefundResultDto = {
    refundId: `RF-${Object.keys(refunds).length + 1}`,
    amount,
    currency,
    order: applyRefund(order, lines),
  }
  save({
    order: result.order,
    refunds: { ...refunds, [idempotencyKey]: { request: requestBody, result } },
  })
  return result
}

/** Demo only: another staff member refunds part of the same selection first. */
export function refundAsColleague(
  orderId: string,
  { units, addons }: RefundRequestDto['selection'],
) {
  const order = getOrder(orderId)
  const firstChoice = {
    units: units.slice(0, 1),
    addons: units.length > 0 ? [] : addons.slice(0, 1),
    deliveryFee: units.length + addons.length === 0,
  }
  save({ ...load(), order: applyRefund(order, quoteRefund(order, firstChoice).lines) })
}
