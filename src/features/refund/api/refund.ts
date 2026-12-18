import { useMutation, useQueryClient } from '@tanstack/react-query'
import { orderQuery } from '@/features/order/api/order'
import { ApiError, http } from '@/lib/http'
import { toDecimal } from '@/lib/money'
import type { RefundDetails } from '../details'
import type { RefundSelection } from '../rules/selection'
import type { KeySource } from './idempotency'
import {
  quoteSchema,
  refundResultSchema,
  type RefundQuote,
  type RefundRequestDto,
  type RefundResult,
} from './schema'

const refundsPath = (orderId: string) => `/orders/${encodeURIComponent(orderId)}/refunds`

/** The backend refused because the order is no longer what staff were looking at. */
export const isOrderChanged = (error: Error | null) =>
  error instanceof ApiError && error.status === 409

/** Asks the backend what this selection is worth. Changes nothing. */
export function useRefundQuote(orderId: string) {
  return useMutation({
    mutationFn: async (selection: RefundSelection): Promise<RefundQuote> => {
      const { data } = await http.post<unknown>(`${refundsPath(orderId)}/quote`, { selection })
      return quoteSchema.parse(data)
    },
  })
}

const submitKey = (orderId: string) => ['submit-refund', orderId]

/**
 * Tells whether a refund is being sent at this very moment. Nothing may close then, or staff would
 * not see how it ended. A mutation's `isPending` is still false for a moment after the click.
 */
export function useIsSendingRefund(orderId: string) {
  const queryClient = useQueryClient()
  return () => queryClient.isMutating({ mutationKey: submitKey(orderId) }) > 0
}

export type SubmitRefundInput = {
  selection: RefundSelection
  quote: RefundQuote
  details: RefundDetails
}

/**
 * Sends the refund with the quoted amount, which the backend checks against its own. Safe to call
 * again with the same input after a failure, as long as `keyFor` is the same key source.
 */
export function useSubmitRefund(orderId: string, keyFor: KeySource) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: submitKey(orderId),
    mutationFn: async ({ selection, quote, details }: SubmitRefundInput): Promise<RefundResult> => {
      const body: RefundRequestDto = {
        selection,
        ...details,
        expectedAmount: toDecimal(quote.amount, quote.currency),
      }
      const { data } = await http.post<unknown>(refundsPath(orderId), body, {
        headers: { 'Idempotency-Key': keyFor({ orderId, ...body }) },
      })
      return refundResultSchema.parse(data)
    },
    onSuccess: ({ order }) => {
      queryClient.setQueryData(orderQuery(orderId).queryKey, order)
      // A repeated request is answered with the order as it was the first time, so also check for
      // anything that happened since. This replaces a reload that started before the refund, too.
      void queryClient.invalidateQueries(orderQuery(orderId))
    },
    onError: (error) => {
      // After a timeout or a server error the refund may still have gone through. Reload the order
      // so the page shows what really happened, even if staff give up instead of trying again.
      if (!isOrderChanged(error)) void queryClient.invalidateQueries(orderQuery(orderId))
    },
  })
}
