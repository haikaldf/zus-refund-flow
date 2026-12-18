import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'
import { openRefund } from '@/test/refundFlow'

const AMERICANO = 'Hazelnut Americano with Oat Milk and Brown Sugar Syrup'

test('Next is only available once something is selected', async () => {
  const { tick } = await openRefund()
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

  await tick('Delivery fee (optional)')
  expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
})

test('previews the refund with the amount the backend quoted, not the estimate', async () => {
  server.use(
    http.post('*/refunds/quote', () =>
      HttpResponse.json({
        currency: 'MYR',
        amount: 12.5,
        lines: [{ type: 'unit', unitId: 'L1-2', name: 'Iced Spanish Latte', amount: 12.5 }],
      }),
    ),
  )
  const { tick, next, reviewStep, total } = await openRefund()
  await tick('Iced Spanish Latte 2 of 2')
  expect(total()).toHaveTextContent(/RM\s15\.90/)

  await next()

  expect(await reviewStep()).toBeInTheDocument()
  expect(total()).toHaveTextContent(/RM\s12\.50/)
})

test('the preview says which drink a lone add-on belongs to', async () => {
  const { tick, next, reviewStep } = await openRefund()
  await tick('Iced Spanish Latte 2 of 2')
  await tick(`Oat Milk for ${AMERICANO} 2 of 2`)
  await next()
  await reviewStep()

  const rows = within(screen.getByRole('list', { name: 'Items to refund' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent?.replace(/\s+/g, ' '))
  expect(rows).toEqual([
    'Iced Spanish Latte 2 of 2RM 13.90',
    'Extra Shot RM 2.00',
    `Oat Milk add-on only, from ${AMERICANO} 2 of 2RM 1.50`,
  ])
})

test('asks for a reason and a channel before confirming, and focuses the first gap', async () => {
  const { user, tick, next, reviewStep, fillDetails } = await openRefund()
  await tick('Butter Croissant 1 of 3')
  await next()
  await reviewStep()

  await user.click(screen.getByRole('button', { name: 'Confirm' }))

  const reason = screen.getByRole('combobox', { name: 'Reason' })
  expect(reason).toHaveFocus()
  expect(reason).toHaveAccessibleDescription('Choose a reason.')
  expect(screen.getByText('Choose where the refund goes.')).toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

  await fillDetails()
  await user.click(screen.getByRole('button', { name: 'Confirm' }))
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName(/Refund RM\s7\.90\?/)
})

test('Back keeps the selection, and the form is still filled in afterwards', async () => {
  const { user, checkbox, tick, next, reviewStep, selectStep, fillDetails, total } =
    await openRefund()
  await tick('Butter Croissant 1 of 3')
  await next()
  await reviewStep()
  await fillDetails()

  await user.click(screen.getByRole('button', { name: 'Back' }))
  await selectStep()
  expect(checkbox('Butter Croissant 1 of 3')).toBeChecked()

  await tick('Butter Croissant 2 of 3')
  await next()
  await reviewStep()
  expect(total()).toHaveTextContent(/RM\s15\.80/)
  expect(screen.getByRole('combobox', { name: 'Reason' })).toHaveTextContent('Quality issue')
  expect(screen.getByRole('radio', { name: 'In-app credit' })).toBeChecked()
})

test('a failed quote keeps staff in step 1 with their selection, and Next tries again', async () => {
  setScenario('fail-quote')
  const { checkbox, tick, next, reviewStep } = await openRefund()
  await tick('Butter Croissant 1 of 3')
  await next()

  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t be checked')
  expect(checkbox('Butter Croissant 1 of 3')).toBeChecked()

  await next()
  expect(await reviewStep()).toBeInTheDocument()
})
