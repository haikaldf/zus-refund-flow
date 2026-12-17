import { describe, expect, test } from 'vitest'
import { orderSchema } from '@/features/order/api/schema'
import { quoteSchema, type RefundRequestDto } from '@/features/refund/api/schema'
import { refundTotal, resolveSelection } from '@/features/refund/rules/calculation'
import { selectAllItems, type RefundSelection } from '@/features/refund/rules/selection'
import { sampleOrder, sampleOrderDto } from '@/test/orders'
import { quoteRefund } from './pricing'
import { setScenario } from './scenarios'

const ORDER_URL = 'http://localhost/api/orders/ORD-10482'

const latte: RefundRequestDto = {
  selection: { units: ['L1-2'], addons: [], deliveryFee: false },
  reason: 'quality_issue',
  channel: 'original_payment_method',
  expectedAmount: 15.9,
}

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${ORDER_URL}${path}`, { method: 'POST', body: JSON.stringify(body), headers })

const submit = (body: unknown, key = 'key-1') => post('/refunds', body, { 'Idempotency-Key': key })

const getOrder = async () => orderSchema.parse(await (await fetch(ORDER_URL)).json())

describe('GET order', () => {
  test('returns the sample order', async () => {
    expect(await getOrder()).toEqual(sampleOrder())
  })

  test('answers 404 for an unknown order', async () => {
    const response = await fetch('http://localhost/api/orders/nope')

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ code: 'ORDER_NOT_FOUND' })
  })
})

describe('POST quote', () => {
  test('prices a drink together with its add-ons', async () => {
    const response = await post('/refunds/quote', { selection: latte.selection })

    expect(await response.json()).toMatchObject({
      amount: 15.9,
      lines: [
        { type: 'unit', unitId: 'L1-2', amount: 13.9 },
        { type: 'addon', addonId: 'A1', amount: 2 },
      ],
    })
  })

  test.each([
    ['an empty selection', { units: [], addons: [], deliveryFee: false }, 422],
    ['an unknown unit', { units: ['nope'], addons: [], deliveryFee: false }, 422],
    ['a refunded unit', { units: ['L1-1'], addons: [], deliveryFee: false }, 409],
    ['a malformed selection', { units: 'L1-2' }, 422],
  ])('rejects %s', async (_, selection, status) => {
    expect((await post('/refunds/quote', { selection })).status).toBe(status)
  })
})

describe('POST refund', () => {
  test('refunds the selection and moves the order to partially refunded', async () => {
    const response = await submit(latte)
    const order = await getOrder()

    expect(response.status).toBe(201)
    expect(order.status).toBe('partially_refunded')
    expect(order.items[0]?.units[1]).toMatchObject({
      status: 'refunded',
      addons: [{ status: 'refunded' }],
    })
  })

  test('moves the order to refunded once every item is, even if the delivery fee was kept', async () => {
    const selection = { ...selectAllItems(sampleOrder()), deliveryFee: false }
    await submit({ ...latte, selection, expectedAmount: 56.5 })
    const order = await getOrder()

    expect(order.status).toBe('refunded')
    expect(order.deliveryFee?.status).toBe('paid')
  })

  test('answers a repeated request with the first result instead of refunding again', async () => {
    const first: unknown = await (await submit(latte)).json()
    const second = await submit(latte)

    expect(second.status).toBe(201)
    expect(await second.json()).toEqual(first)
  })

  test('rejects a second refund of the same item, a wrong amount, and a missing key', async () => {
    const wrongAmount = await submit({ ...latte, expectedAmount: 10 })
    expect(wrongAmount.status).toBe(409)
    expect(await wrongAmount.json()).toMatchObject({ code: 'AMOUNT_MISMATCH' })

    await submit(latte)
    const repeated = await submit(latte, 'key-2')
    expect(repeated.status).toBe(409)
    expect(await repeated.json()).toMatchObject({ code: 'ALREADY_REFUNDED' })

    expect((await post('/refunds', latte)).status).toBe(400)
  })

  test('the conflict scenario has a colleague refund the item first', async () => {
    setScenario('conflict')

    expect((await submit(latte)).status).toBe(409)
    expect((await getOrder()).items[0]?.units[1]?.status).toBe('refunded')
  })
})

test('the app and the backend agree on the amount for every possible selection', () => {
  const order = sampleOrder()
  const dto = sampleOrderDto()
  const { units, addons } = selectAllItems(order)
  const choices: Partial<RefundSelection>[] = [
    ...units.map((unitId) => ({ units: [unitId] })),
    ...addons.map((addon) => ({ addons: [addon] })),
    ...['A2', 'A3'].map((addonId) => ({ addons: [{ unitId: 'L2-1', addonId }] })),
    { addons: [{ unitId: 'L1-2', addonId: 'A1' }] },
    { deliveryFee: true },
  ]

  // Each bit of the mask decides whether one choice is in the selection.
  for (let mask = 1; mask < 2 ** choices.length; mask++) {
    const picked = choices.filter((_, index) => mask & (1 << index))
    const selection: RefundSelection = {
      units: picked.flatMap((choice) => choice.units ?? []),
      addons: picked.flatMap((choice) => choice.addons ?? []),
      deliveryFee: picked.some((choice) => choice.deliveryFee),
    }
    const estimate = resolveSelection(order, selection)
    const quote = quoteSchema.parse(quoteRefund(dto, selection))

    expect(quote.amount).toBe(refundTotal(estimate))
    expect(quote.lines).toEqual(estimate)
  }
})
