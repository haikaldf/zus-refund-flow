import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'
import { renderApp } from '@/test/render'

test('loads the order and shows one row per unit with its own add-ons', async () => {
  renderApp()

  expect(screen.getByRole('status')).toHaveTextContent('Loading order')
  expect(await screen.findByRole('heading', { name: 'Order ORD-10482' })).toBeInTheDocument()
  expect(screen.getByText(/Placed 26 Oct 2026, 9:15/)).toBeInTheDocument()

  const items = screen.getByRole('list', { name: 'Items' })
  expect(within(items).getAllByText('Butter Croissant')).toHaveLength(3)
  expect(within(items).getAllByText('Oat Milk')).toHaveLength(2)
  // L1-1, its extra shot, and L2-2
  expect(within(items).getAllByText('Refunded')).toHaveLength(3)
})

test('retries once by itself, then shows the error and recovers on "Try again"', async () => {
  setScenario('fail-order')
  const user = renderApp()

  expect(await screen.findByRole('alert')).toHaveTextContent('The order couldn’t be loaded')
  await user.click(screen.getByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('heading', { name: 'Order ORD-10482' })).toBeInTheDocument()
})

test('says so when the order does not exist, without offering a retry', async () => {
  server.use(
    http.get('*/api/orders/:orderId', () =>
      HttpResponse.json({ code: 'ORDER_NOT_FOUND', message: '' }, { status: 404 }),
    ),
  )
  renderApp()

  expect(await screen.findByRole('alert')).toHaveTextContent('Order ORD-10482 doesn’t exist')
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
})
