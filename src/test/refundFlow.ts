import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { server } from '@/mocks/server'
import { renderApp } from './render'

/** Notes every refund that is submitted, then lets the mock API answer as usual. */
export function recordSubmissions() {
  const submissions: { key: string | null; body: unknown }[] = []
  server.use(
    http.post('*/api/orders/:orderId/refunds', async ({ request }) => {
      const body: unknown = await request.clone().json()
      submissions.push({ key: request.headers.get('Idempotency-Key'), body })
    }),
  )
  return submissions
}

/** Steps through the refund flow the way staff do, so each test only spells out what it is about. */
export async function openRefund() {
  const user = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Refund' }))

  const checkbox = (name: string) => screen.getByRole('checkbox', { name })
  return {
    user,
    checkbox,
    tick: (name: string) => user.click(checkbox(name)),
    /** The footer's total, which is the only amount next to "Refund total". */
    total: () => within(screen.getByRole('dialog')).getByText('Refund total').parentElement,
    next: () => user.click(screen.getByRole('button', { name: 'Next' })),
    reviewStep: () => screen.findByRole('dialog', { name: 'Review refund' }),
    selectStep: () => screen.findByRole('dialog', { name: 'Select items to refund' }),
    fillDetails: async () => {
      await user.click(screen.getByRole('combobox', { name: 'Reason' }))
      await user.click(screen.getByRole('option', { name: 'Quality issue' }))
      await user.click(screen.getByRole('radio', { name: 'In-app credit' }))
    },
  }
}

/** Goes through both steps and stops at the open confirmation dialog. */
export async function openConfirmation(...rows: string[]) {
  const flow = await openRefund()

  async function confirmSelection(...names: string[]) {
    for (const name of names) await flow.tick(name)
    await flow.next()
    await flow.reviewStep()
    await flow.fillDetails()
    await flow.user.click(screen.getByRole('button', { name: 'Confirm' }))
  }
  await confirmSelection(...rows)

  const inDialog = () => within(screen.getByRole('alertdialog'))
  return {
    ...flow,
    confirmSelection,
    press: (name: string) => flow.user.click(inDialog().getByRole('button', { name })),
  }
}
