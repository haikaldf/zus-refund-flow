import { expect, test } from 'vitest'
import { formatOrderTime } from './date'

test("shows the time in the order's country", () => {
  const text = formatOrderTime('2026-10-26T01:15:00Z', 'MY')

  expect(text).toMatch(/26 Oct 2026/)
  expect(text).toMatch(/9:15/)
  expect(text).toMatch(/MYT|GMT\+8/)
})

test('moves to the next day when the local date is ahead of UTC', () => {
  expect(formatOrderTime('2026-10-26T20:00:00Z', 'MY')).toMatch(/27 Oct 2026/)
})

test('falls back to UTC, and says so, for an unknown country', () => {
  const text = formatOrderTime('2026-10-26T01:15:00Z', 'ZZ')

  expect(text).toMatch(/1:15/)
  expect(text).toMatch(/UTC/)
})
