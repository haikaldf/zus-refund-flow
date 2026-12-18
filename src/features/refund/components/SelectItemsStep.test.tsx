import { screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { openRefund } from '@/test/refundFlow'

const AMERICANO = 'Hazelnut Americano with Oat Milk and Brown Sugar Syrup'

test('ticking a drink ticks and locks its add-ons, and the total follows', async () => {
  const { checkbox, tick, total } = await openRefund()
  expect(total()).toHaveTextContent(/RM\s0\.00/)

  await tick('Iced Spanish Latte 2 of 2')

  const extraShot = checkbox('Extra Shot for Iced Spanish Latte 2 of 2')
  expect(extraShot).toBeChecked()
  expect(extraShot).toBeDisabled()
  expect(extraShot).toHaveAccessibleDescription('Included with item')
  expect(total()).toHaveTextContent(/RM\s15\.90/)

  await tick('Iced Spanish Latte 2 of 2')
  expect(extraShot).not.toBeChecked()
  expect(total()).toHaveTextContent(/RM\s0\.00/)
})

test('an add-on can be refunded alone, also on a drink that was refunded earlier', async () => {
  const { checkbox, tick, total } = await openRefund()

  await tick(`Oat Milk for ${AMERICANO} 1 of 2`)
  expect(checkbox(`${AMERICANO} 1 of 2`)).not.toBeChecked()
  expect(checkbox(`Oat Milk for ${AMERICANO} 2 of 2`)).not.toBeChecked()

  await tick(`Brown Sugar Syrup for ${AMERICANO} 2 of 2`)
  expect(total()).toHaveTextContent(/RM\s2\.50/)
})

test('refunded items are locked and say why', async () => {
  const { checkbox } = await openRefund()

  for (const name of ['Iced Spanish Latte 1 of 2', `${AMERICANO} 2 of 2`]) {
    expect(checkbox(name)).toBeDisabled()
    expect(checkbox(name)).not.toBeChecked()
    expect(checkbox(name)).toHaveAccessibleDescription('Refunded')
  }
})

test('select all is a full refund and leaves the delivery fee as a separate choice', async () => {
  const { checkbox, tick, total } = await openRefund()

  await tick('Butter Croissant 1 of 3')
  expect(checkbox('Select all items')).toBePartiallyChecked()

  await tick('Select all items')
  expect(checkbox('Select all items')).toBeChecked()
  expect(checkbox('Delivery fee (optional)')).not.toBeChecked()
  expect(screen.getByText('Full refund')).toBeInTheDocument()
  expect(screen.getByText('Delivery fee not included')).toBeInTheDocument()
  expect(total()).toHaveTextContent(/RM\s56\.50/)

  await tick('Delivery fee (optional)')
  expect(screen.queryByText('Delivery fee not included')).not.toBeInTheDocument()
  expect(total()).toHaveTextContent(/RM\s61\.50/)

  await tick('Select all items')
  expect(checkbox('Delivery fee (optional)')).toBeChecked()
  expect(total()).toHaveTextContent(/RM\s5\.00/)
})

test('closing starts over, and returns focus to the Refund button', async () => {
  const { user, tick } = await openRefund()
  await tick('Butter Croissant 1 of 3')
  await user.keyboard('{Escape}')

  const refundButton = screen.getByRole('button', { name: 'Refund' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await waitFor(() => expect(refundButton).toHaveFocus())

  await user.click(refundButton)
  expect(screen.getByRole('checkbox', { name: 'Butter Croissant 1 of 3' })).not.toBeChecked()
})
