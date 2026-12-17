import { describe, expect, test } from 'vitest'
import { sampleOrder, sampleOrderDto } from '@/test/orders'
import { orderSchema } from './schema'

describe('orderSchema', () => {
  test('converts prices to minor units', () => {
    const order = sampleOrder()

    expect(order.items.map((item) => item.price)).toEqual([1390, 1190, 790])
    expect(order.deliveryFee).toEqual({ price: 500, status: 'paid' })
  })

  test.each([0, null, undefined])('has no delivery fee when the API sends %s', (deliveryFee) => {
    expect(sampleOrder((dto) => void (dto.deliveryFee = deliveryFee)).deliveryFee).toBeNull()
  })

  test('rejects a response that does not match the contract', () => {
    const broken = { ...sampleOrderDto(), currency: undefined }

    expect(orderSchema.safeParse(broken).success).toBe(false)
  })
})
