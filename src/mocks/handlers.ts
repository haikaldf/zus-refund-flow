import { delay, http, HttpResponse } from 'msw'
import type { z } from 'zod'
import { quoteRequestSchema, refundRequestSchema } from '@/features/refund/api/schema'
import { ApiFault } from './apiFault'
import { createRefund, getOrder, refundAsColleague } from './db'
import { quoteRefund } from './pricing'
import { isScenario, takeFailure } from './scenarios'

const ORDER_PATH = '*/api/orders/:orderId'

type OrderParams = { orderId: string }

function latency() {
  if (import.meta.env.MODE === 'test') return Promise.resolve()
  return delay(isScenario('slow') ? 4000 : 300 + Math.random() * 600)
}

const serverError = () => new ApiFault(500, 'INTERNAL_ERROR', 'Something went wrong.')

async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body = schema.safeParse(await request.json().catch(() => null))
  if (!body.success) throw new ApiFault(422, 'INVALID_REQUEST', body.error.message)
  return body.data
}

/** Adds latency and turns faults into error responses, so each handler only holds its own logic. */
async function respond(answer: () => Promise<Response> | Response): Promise<Response> {
  await latency()
  try {
    return await answer()
  } catch (error) {
    const { status, code, message } = error instanceof ApiFault ? error : serverError()
    return HttpResponse.json({ code, message }, { status })
  }
}

export const handlers = [
  http.get<OrderParams>(ORDER_PATH, ({ params }) =>
    respond(() => {
      if (takeFailure('fail-order')) throw serverError()
      return HttpResponse.json(getOrder(params.orderId))
    }),
  ),

  http.post<OrderParams>(`${ORDER_PATH}/refunds/quote`, ({ params, request }) =>
    respond(async () => {
      if (takeFailure('fail-quote')) throw serverError()
      const { selection } = await parseBody(request, quoteRequestSchema)
      return HttpResponse.json(quoteRefund(getOrder(params.orderId), selection))
    }),
  ),

  http.post<OrderParams>(`${ORDER_PATH}/refunds`, ({ params, request }) =>
    respond(async () => {
      if (takeFailure('fail-submit')) throw serverError()

      const idempotencyKey = request.headers.get('Idempotency-Key')
      if (!idempotencyKey) {
        throw new ApiFault(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is missing.')
      }
      const body = await parseBody(request, refundRequestSchema)
      if (takeFailure('conflict')) refundAsColleague(params.orderId, body.selection)

      const result = createRefund(params.orderId, idempotencyKey, body)
      // The refund went through but the answer never arrives: the case idempotency keys exist for.
      if (takeFailure('timeout')) await delay('infinite')
      return HttpResponse.json(result, { status: 201 })
    }),
  ),
]
