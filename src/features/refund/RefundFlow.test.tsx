import { screen, waitFor } from '@testing-library/react'
import { delay, http as mockHttp } from 'msw'
import { afterEach, expect, test } from 'vitest'
import { http } from '@/lib/http'
import { refundAsColleague } from '@/mocks/db'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'
import { openConfirmation, openRefund, recordSubmissions } from '@/test/refundFlow'

const REQUEST_TIMEOUT = http.defaults.timeout

afterEach(() => {
  http.defaults.timeout = REQUEST_TIMEOUT
})

const LATTE = 'Iced Spanish Latte 2 of 2'

test('a confirmed refund closes every dialog and updates the order page', async () => {
  const submissions = recordSubmissions()
  const { press } = await openConfirmation(LATTE)

  await press('Confirm refund')

  expect(await screen.findByText(/RM\s15\.90 refunded/)).toBeInTheDocument()
  expect(screen.getByText('Sent to: in-app credit')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByText('Partially refunded')).toBeInTheDocument()
  expect(submissions).toEqual([
    {
      key: expect.any(String) as string,
      body: {
        selection: { units: ['L1-2'], addons: [], deliveryFee: false },
        reason: 'quality_issue',
        channel: 'in_app_credit',
        expectedAmount: 15.9,
      },
    },
  ])
})

test('cancelling the confirmation keeps the refund modal open, with everything filled in', async () => {
  const submissions = recordSubmissions()
  const { press } = await openConfirmation(LATTE)

  await press('Cancel')

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('dialog', { name: 'Review refund' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Reason' })).toHaveTextContent('Quality issue')
  expect(submissions).toHaveLength(0)
})

test('a failed refund can be sent again with the same key', async () => {
  setScenario('fail-submit')
  const submissions = recordSubmissions()
  const { press } = await openConfirmation(LATTE)

  await press('Confirm refund')
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t be confirmed')

  await press('Try again')
  expect(await screen.findByText(/RM\s15\.90 refunded/)).toBeInTheDocument()
  expect(submissions).toHaveLength(2)
  expect(submissions[1]).toEqual(submissions[0])
})

test('when the answer is lost, trying again confirms the first refund instead of paying twice', async () => {
  setScenario('timeout')
  http.defaults.timeout = 100
  const { press } = await openConfirmation(LATTE)

  await press('Confirm refund')
  expect(await screen.findByRole('alert')).toHaveTextContent('took too long')

  await press('Try again')
  expect(await screen.findByText(/RM\s15\.90 refunded/)).toBeInTheDocument()
  // RM 27.80 before, plus this refund once.
  expect(screen.getByText('Refunded so far').parentElement).toHaveTextContent(/RM\s43\.70/)
})

test('the confirmation can’t be closed while the refund is being sent', async () => {
  setScenario('timeout')
  http.defaults.timeout = 300
  const { user, press } = await openConfirmation(LATTE)

  await press('Confirm refund')
  await user.keyboard('{Escape}')
  await press('Cancel')

  expect(screen.getByRole('button', { name: 'Refunding…' })).toBeInTheDocument()
})

test('when a colleague refunds the item first, staff return to step 1 with the latest order', async () => {
  setScenario('conflict')
  const { press, selectStep, checkbox, total } = await openConfirmation(
    LATTE,
    'Butter Croissant 1 of 3',
  )

  await press('Confirm refund')

  expect(await selectStep()).toBeInTheDocument()
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('alert')).toHaveTextContent('This order changed')
  expect(checkbox(LATTE)).toBeDisabled()
  expect(checkbox(LATTE)).not.toBeChecked()
  // The other choice is still there.
  expect(checkbox('Butter Croissant 1 of 3')).toBeChecked()
  expect(total()).toHaveTextContent(/RM\s7\.90/)
})

test('while the changed order reloads, step 1 is locked and staff are not told to try again', async () => {
  setScenario('conflict')
  const { press, selectStep, checkbox } = await openConfirmation(LATTE)
  server.use(mockHttp.get('*/api/orders/:orderId', () => delay('infinite')))

  await press('Confirm refund')
  await selectStep()

  expect(screen.getByRole('alert')).toHaveTextContent('Loading the latest version…')
  expect(screen.queryByText(/try again/i)).not.toBeInTheDocument()
  expect(checkbox('Butter Croissant 1 of 3')).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
})

test('a conflict while getting the quote also reloads the order', async () => {
  const { tick, next, checkbox } = await openRefund()
  await tick(LATTE)
  refundAsColleague('ORD-10482', { units: ['L1-2'], addons: [], deliveryFee: false })
  await next()

  expect(await screen.findByRole('alert')).toHaveTextContent('This order changed')
  expect(checkbox(LATTE)).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
})

test('after refunding everything, the order is refunded and no further refund can start', async () => {
  const { press } = await openConfirmation('Select all items', 'Delivery fee (optional)')
  await press('Confirm refund')

  expect(await screen.findByText(/RM\s61\.50 refunded/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Refund' })).toBeDisabled()
  expect(screen.getByText('Nothing left to refund')).toBeInTheDocument()
  await waitFor(() =>
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveTextContent('Refunded'),
  )
})
