import { onlineManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { http as mockHttp, HttpResponse } from 'msw'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { http } from '@/lib/http'
import { refundAsColleague } from '@/mocks/db'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'
import { findUnit, sampleOrderDto } from '@/test/orders'
import { openConfirmation, openRefund, recordSubmissions } from '@/test/refundFlow'

/** What happens when the connection drops, or the order changes, part way through a refund. */

const LATTE = 'Iced Spanish Latte 2 of 2'
const AMERICANO = 'Hazelnut Americano with Oat Milk and Brown Sugar Syrup'
const ORDER_PATH = '*/api/orders/:orderId'
const REQUEST_TIMEOUT = http.defaults.timeout

const colleagueRefunds = (unitId: string) =>
  refundAsColleague('ORD-10482', { units: [unitId], addons: [], deliveryFee: false })

const orderFailsToLoad = () =>
  server.use(mockHttp.get(ORDER_PATH, () => HttpResponse.json(null, { status: 500 })))

const orderWithRefundedDrink = () =>
  sampleOrderDto((dto) => void (findUnit(dto, 'L2-1').status = 'refunded'))

const orderWithFreeCroissants = () =>
  sampleOrderDto((dto) => {
    for (const item of dto.items) if (item.lineId === 'L3') item.unitPrice = 0
  })

/** TanStack Query reloads the order when staff come back to the browser tab. */
function returnToTab() {
  act(() => {
    window.dispatchEvent(new Event('visibilitychange'))
  })
}

beforeEach(() => {
  http.defaults.timeout = 200
})

afterEach(() => {
  http.defaults.timeout = REQUEST_TIMEOUT
  onlineManager.setOnline(true)
})

test('a refund sent while offline fails right away and is not sent later by itself', async () => {
  const submissions = recordSubmissions()
  const { press } = await openConfirmation(LATTE)
  onlineManager.setOnline(false)
  server.use(mockHttp.post(`${ORDER_PATH}/refunds`, () => HttpResponse.error()))

  await press('Confirm refund')
  expect(await screen.findByRole('alert')).toHaveTextContent('can’t be reached')

  server.resetHandlers()
  onlineManager.setOnline(true)
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(submissions).toHaveLength(0)
})

test('when the changed order can’t be reloaded, staff are told and can try again', async () => {
  setScenario('conflict')
  const { user, press, selectStep, checkbox } = await openConfirmation(LATTE)
  orderFailsToLoad()

  await press('Confirm refund')
  await selectStep()

  expect(await screen.findByText(/latest version couldn’t be loaded/)).toBeInTheDocument()
  expect(screen.queryByText(/now seeing the latest version/)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

  server.resetHandlers()
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText(/now seeing the latest version/)).toBeInTheDocument()
  expect(checkbox(LATTE)).toBeDisabled()
})

test('an add-on still works after its ticked drink is refunded by a colleague', async () => {
  // Only the drink is refunded, as on L2-2 in the sample order.
  const { tick, checkbox } = await openRefund()
  await tick(`${AMERICANO} 1 of 2`)
  server.use(mockHttp.get(ORDER_PATH, () => HttpResponse.json(orderWithRefundedDrink())))
  returnToTab()
  await waitFor(() => expect(checkbox(`${AMERICANO} 1 of 2`)).toBeDisabled())

  await tick(`Oat Milk for ${AMERICANO} 1 of 2`)
  expect(checkbox(`Oat Milk for ${AMERICANO} 1 of 2`)).toBeChecked()
})

test('a repeated refund doesn’t hide what a colleague refunded in the meantime', async () => {
  setScenario('timeout')
  const { press } = await openConfirmation(LATTE)
  await press('Confirm refund')
  await screen.findByRole('alert')
  colleagueRefunds('L3-1')

  await press('Try again')

  await screen.findByText(/RM\s15\.90 refunded/)
  // RM 27.80 before, this refund of RM 15.90, and the colleague's RM 7.90.
  await waitFor(() =>
    expect(screen.getByText('Refunded so far').parentElement).toHaveTextContent(/RM\s51\.60/),
  )
})

test('Next stays off when only free items are selected', async () => {
  server.use(mockHttp.get(ORDER_PATH, () => HttpResponse.json(orderWithFreeCroissants())))
  const { tick } = await openRefund()
  await tick('Butter Croissant 1 of 3')

  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  expect(screen.getByText(/nothing to pay back/)).toBeInTheDocument()
})

test('the same refund keeps its key after the modal is closed and opened again', async () => {
  server.use(mockHttp.post(`${ORDER_PATH}/refunds`, () => HttpResponse.error(), { once: true }))
  const submissions = recordSubmissions()
  const flow = await openConfirmation(LATTE)
  await flow.press('Confirm refund')
  await screen.findByRole('alert')
  await flow.press('Cancel')
  await flow.user.click(screen.getByRole('button', { name: 'Close' }))

  await flow.user.click(screen.getByRole('button', { name: 'Refund' }))
  await flow.confirmSelection(LATTE)
  await flow.press('Confirm refund')
  await screen.findByText(/RM\s15\.90 refunded/)

  expect(submissions).toHaveLength(2)
  expect(submissions[1]).toEqual(submissions[0])
})

test('the order page warns when the order may be out of date', async () => {
  const { user } = await openRefund()
  await user.keyboard('{Escape}')
  orderFailsToLoad()
  returnToTab()

  expect(await screen.findByText(/may be out of date/)).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Order ORD-10482' })).toBeInTheDocument()

  server.resetHandlers()
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.queryByText(/may be out of date/)).not.toBeInTheDocument())
})

test('a slow reload from an earlier attempt doesn’t interrupt a new one', async () => {
  const flow = await openRefund()
  await flow.tick(LATTE)
  colleagueRefunds('L1-2')
  let finishReload = () => {}
  const reload = new Promise<void>((resolve) => (finishReload = resolve))
  http.defaults.timeout = 5000
  server.use(mockHttp.get(ORDER_PATH, async () => void (await reload)))
  await flow.next()

  await flow.user.click(await screen.findByRole('button', { name: 'Cancel' }))
  await flow.user.click(screen.getByRole('button', { name: 'Refund' }))
  await flow.tick('Butter Croissant 1 of 3')
  await flow.next()
  await flow.reviewStep()
  finishReload()
  await new Promise((resolve) => setTimeout(resolve, 50))

  expect(screen.getByRole('dialog', { name: 'Review refund' })).toBeInTheDocument()
})

test('cancelling the confirmation returns focus to the Confirm button', async () => {
  const { press } = await openConfirmation(LATTE)
  await press('Cancel')

  await waitFor(() => expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus())
})

test('pressing Esc right after confirming doesn’t hide how the refund ended', async () => {
  await openConfirmation(LATTE)

  // No pause in between: `user` would add one, and by then the app already shows it is sending.
  fireEvent.click(screen.getByRole('button', { name: 'Confirm refund' }))
  fireEvent.keyDown(document, { key: 'Escape' })

  expect(await screen.findByText(/RM\s15\.90 refunded/)).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
