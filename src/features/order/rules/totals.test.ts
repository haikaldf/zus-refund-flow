import { expect, test } from 'vitest'
import { sampleOrder } from '@/test/orders'
import { orderTotals } from './totals'

test('orderTotals splits the order into refunded and still refundable', () => {
  expect(orderTotals(sampleOrder())).toEqual({ total: 8930, refunded: 2780, refundable: 6150 })
})
