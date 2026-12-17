import { describe, expect, test } from 'vitest'
import { findUnit, sampleOrder } from '@/test/orders'
import {
  EMPTY_SELECTION,
  hasAddon,
  pruneSelection,
  selectAllItems,
  toggleAddon,
  toggleUnit,
} from './selection'

const oatMilk = { unitId: 'L2-1', addonId: 'A2' }

describe('toggleUnit', () => {
  test('ticks and unticks a unit', () => {
    const ticked = toggleUnit(EMPTY_SELECTION, 'L2-1')

    expect(ticked.units).toEqual(['L2-1'])
    expect(toggleUnit(ticked, 'L2-1')).toEqual(EMPTY_SELECTION)
  })

  test('takes over add-ons ticked earlier, so unticking the unit clears the row', () => {
    const withAddon = toggleAddon(EMPTY_SELECTION, oatMilk)
    const withUnit = toggleUnit(withAddon, 'L2-1')

    expect(withUnit.addons).toEqual([])
    expect(toggleUnit(withUnit, 'L2-1')).toEqual(EMPTY_SELECTION)
  })
})

describe('toggleAddon', () => {
  test('ticks one unit’s add-on without ticking the same add-on on another unit', () => {
    const selection = toggleAddon(EMPTY_SELECTION, oatMilk)

    expect(hasAddon(selection, oatMilk)).toBe(true)
    expect(hasAddon(selection, { unitId: 'L2-2', addonId: 'A2' })).toBe(false)
  })

  test('does nothing while the unit is ticked, because its add-ons must go with it', () => {
    const selection = toggleUnit(EMPTY_SELECTION, 'L2-1')

    expect(toggleAddon(selection, oatMilk)).toBe(selection)
  })

  test('ticking every add-on does not tick the unit', () => {
    const both = toggleAddon(toggleAddon(EMPTY_SELECTION, oatMilk), {
      unitId: 'L2-1',
      addonId: 'A3',
    })

    expect(both.units).toEqual([])
  })
})

test('selectAllItems takes every paid unit, plus paid add-ons left on a refunded unit', () => {
  expect(selectAllItems(sampleOrder())).toEqual({
    units: ['L1-2', 'L2-1', 'L3-1', 'L3-2', 'L3-3'],
    addons: [
      { unitId: 'L2-2', addonId: 'A2' },
      { unitId: 'L2-2', addonId: 'A3' },
    ],
  })
})

test('pruneSelection drops what was refunded in the meantime and what does not exist', () => {
  const order = sampleOrder((dto) => {
    findUnit(dto, 'L3-1').status = 'refunded'
    dto.deliveryFeeStatus = 'refunded'
  })

  expect(
    pruneSelection(order, {
      units: ['L3-1', 'L3-2', 'nope'],
      addons: [oatMilk, { unitId: 'L1-1', addonId: 'A1' }],
      deliveryFee: true,
    }),
  ).toEqual({ units: ['L3-2'], addons: [oatMilk], deliveryFee: false })
})
