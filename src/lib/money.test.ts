import { describe, expect, test } from 'vitest'
import { formatMoney, toDecimal, toMinorUnits } from './money'

/** Intl separates the symbol and the number with a non-breaking space. */
const plainSpaces = (text: string) => text.replace(/\s/g, ' ')

describe('toMinorUnits', () => {
  test.each([
    [13.9, 'MYR', 1390],
    [1.1, 'MYR', 110],
    [19.99, 'MYR', 1999],
    [0, 'MYR', 0],
    [500, 'JPY', 500],
    [1.234, 'KWD', 1234],
  ])('converts %d %s to %d', (amount, currency, expected) => {
    expect(toMinorUnits(amount, currency)).toBe(expected)
  })

  test('keeps sums exact where decimals drift', () => {
    expect(0.1 + 0.2).not.toBe(0.3)
    expect(toMinorUnits(0.1, 'MYR') + toMinorUnits(0.2, 'MYR')).toBe(toMinorUnits(0.3, 'MYR'))
  })
})

test('toDecimal reverses toMinorUnits', () => {
  expect(toDecimal(1390, 'MYR')).toBe(13.9)
  expect(toDecimal(500, 'JPY')).toBe(500)
})

describe('formatMoney', () => {
  test("uses the country's own format", () => {
    expect(plainSpaces(formatMoney(1390, { currency: 'MYR', country: 'MY' }))).toBe('RM 13.90')
    expect(plainSpaces(formatMoney(1390, { currency: 'SGD', country: 'SG' }))).toBe('$13.90')
  })

  test('shows no decimals for a currency that has none', () => {
    expect(plainSpaces(formatMoney(500, { currency: 'JPY', country: 'JP' }))).toMatch(/500$/)
  })
})
