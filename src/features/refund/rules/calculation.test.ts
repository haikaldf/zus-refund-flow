import { describe, expect, test } from 'vitest'
import type { Order } from '@/features/order/api/schema'
import { findAddon, findUnit, sampleOrder } from '@/test/orders'
import { itemCoverage, refundTotal, resolveSelection } from './calculation'
import { EMPTY_SELECTION, selectAllItems, type RefundSelection } from './selection'

const select = (selection: Partial<RefundSelection>) => ({ ...EMPTY_SELECTION, ...selection })
const totalOf = (order: Order, selection: Partial<RefundSelection>) =>
  refundTotal(resolveSelection(order, select(selection)))

describe('refund total for the sample order', () => {
  const order = sampleOrder()

  test.each<[string, Partial<RefundSelection>, number]>([
    ['nothing', {}, 0],
    ['a latte, which brings its extra shot', { units: ['L1-2'] }, 1590],
    ['only the oat milk', { addons: [{ unitId: 'L2-1', addonId: 'A2' }] }, 150],
    ['an americano, which brings both add-ons', { units: ['L2-1'] }, 1440],
    [
      'the paid add-ons left on a refunded americano',
      {
        addons: [
          { unitId: 'L2-2', addonId: 'A2' },
          { unitId: 'L2-2', addonId: 'A3' },
        ],
      },
      250,
    ],
    ['two of three croissants', { units: ['L3-1', 'L3-3'] }, 1580],
    ['only the delivery fee', { deliveryFee: true }, 500],
    ['every item', selectAllItems(order), 5650],
    ['every item and the delivery fee', { ...selectAllItems(order), deliveryFee: true }, 6150],
  ])('%s', (_, selection, expected) => {
    expect(totalOf(order, selection)).toBe(expected)
  })
})

describe('refund rules', () => {
  test('an add-on that was already refunded is not paid back again with its drink', () => {
    const order = sampleOrder((dto) => {
      findAddon(dto, 'L2-1', 'A2').status = 'refunded'
    })

    expect(totalOf(order, { units: ['L2-1'] })).toBe(1290)
  })

  test('an add-on ticked along with its drink counts once', () => {
    const addons = [{ unitId: 'L2-1', addonId: 'A2' }]

    expect(totalOf(sampleOrder(), { units: ['L2-1'], addons })).toBe(1440)
  })

  test('refunded units, refunded add-ons and unknown IDs add nothing', () => {
    expect(
      totalOf(sampleOrder(), {
        units: ['L1-1', 'L2-2', 'nope'],
        addons: [
          { unitId: 'L1-1', addonId: 'A1' },
          { unitId: 'L2-1', addonId: 'A1' },
        ],
      }),
    ).toBe(0)
  })

  test('a delivery fee that is missing or already refunded adds nothing', () => {
    const free = sampleOrder((dto) => void (dto.deliveryFee = 0))
    const refunded = sampleOrder((dto) => void (dto.deliveryFeeStatus = 'refunded'))

    expect(totalOf(free, { deliveryFee: true })).toBe(0)
    expect(totalOf(refunded, { deliveryFee: true })).toBe(0)
  })

  test('works in a currency without decimals', () => {
    const order = sampleOrder((dto) => {
      dto.currency = 'JPY'
      for (const item of dto.items) item.unitPrice = 450
    })

    expect(totalOf(order, { units: ['L3-1', 'L3-2'] })).toBe(900)
  })
})

describe('itemCoverage', () => {
  const order = sampleOrder()

  test('ignores the delivery fee', () => {
    expect(itemCoverage(order, select({ deliveryFee: true }))).toBe('none')
    expect(itemCoverage(order, select(selectAllItems(order)))).toBe('all')
  })

  test('is "some" while a paid add-on on a refunded drink is left out', () => {
    expect(itemCoverage(order, select({ units: selectAllItems(order).units }))).toBe('some')
  })

  test('is "none" when nothing is left to refund', () => {
    const refunded = sampleOrder((dto) => {
      for (const { unitId } of dto.items.flatMap((item) => item.units)) {
        const unit = findUnit(dto, unitId)
        unit.status = 'refunded'
        for (const addon of unit.addons) addon.status = 'refunded'
      }
    })

    expect(itemCoverage(refunded, select(selectAllItems(refunded)))).toBe('none')
  })
})
