import { expect, test } from 'vitest'
import { createKeySource } from './idempotency'

test('keeps the key while the request stays the same, and changes it when the request does', () => {
  let count = 0
  const keyFor = createKeySource(() => `key-${++count}`)

  expect(keyFor({ units: ['L1-2'], reason: 'other' })).toBe('key-1')
  expect(keyFor({ units: ['L1-2'], reason: 'other' })).toBe('key-1')
  expect(keyFor({ units: ['L1-2'], reason: 'wrong_item' })).toBe('key-2')
})
