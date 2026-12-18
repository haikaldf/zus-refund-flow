import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { orderQuery } from '@/features/order/api/order'
import type { Order } from '@/features/order/api/schema'
import type { KeySource } from '../api/idempotency'
import {
  isOrderChanged,
  useIsSendingRefund,
  useRefundQuote,
  useSubmitRefund,
  type SubmitRefundInput,
} from '../api/refund'
import { refundDetailsSchema, type CompletedRefund, type RefundDetails } from '../details'
import { pruneSelection } from '../rules/selection'
import { useRefundFlow } from '../store'

/** Where the app is with reloading an order that changed while staff were working on it. */
export type OrderReload = 'none' | 'loading' | 'done' | 'failed'

type RefundStepsOptions = {
  order: Order
  keyFor: KeySource
  onRefunded: (refund: CompletedRefund) => void
}

/**
 * What happens between the steps: pricing the selection, confirming, sending the refund, and going
 * back to step 1 when the order changed. How it looks is up to the components.
 */
export function useRefundSteps({ order, keyFor, onRefunded }: RefundStepsOptions) {
  const queryClient = useQueryClient()
  const { step, selection, goTo, close } = useRefundFlow()
  const quote = useRefundQuote(order.orderId)
  const submission = useSubmitRefund(order.orderId, keyFor)
  const isSending = useIsSendingRefund(order.orderId)
  const form = useForm<RefundDetails>({ resolver: zodResolver(refundDetailsSchema) })
  const [orderReload, setOrderReload] = useState<OrderReload>('none')
  const [toConfirm, setToConfirm] = useState<RefundDetails | null>(null)

  function closeConfirmation() {
    setToConfirm(null)
    submission.reset()
  }

  /**
   * Goes back to step 1 before reloading. Afterwards only this hook's own state changes, so a slow
   * reload can't interrupt staff who closed the modal and started again.
   */
  async function restartWithLatestOrder() {
    closeConfirmation()
    goTo('select')
    setOrderReload('loading')
    try {
      await queryClient.refetchQueries(orderQuery(order.orderId), { throwOnError: true })
      setOrderReload('done')
    } catch {
      setOrderReload('failed')
    }
  }

  function restartIfOrderChanged(error: Error) {
    if (isOrderChanged(error)) void restartWithLatestOrder()
  }

  function requestQuote() {
    setOrderReload('none')
    quote.mutate(pruneSelection(order, selection), {
      onSuccess: () => goTo('review'),
      onError: restartIfOrderChanged,
    })
  }

  const submit = (refund: SubmitRefundInput) =>
    submission.mutate(refund, {
      onSuccess: ({ amount, currency }) => {
        close()
        onRefunded({ amount, currency, channel: refund.details.channel })
      },
      onError: restartIfOrderChanged,
    })

  return {
    /**
     * Set in step 2: the quote and the selection it was made for. Show both and submit both, so
     * what is sent always matches what is shown.
     */
    quoted:
      step === 'review' && quote.data ? { quote: quote.data, selection: quote.variables } : null,
    submit,
    selectStep: {
      orderReload,
      isLoading: quote.isPending,
      // A changed order has its own message.
      error: isOrderChanged(quote.error) ? null : quote.error,
      onNext: requestQuote,
      onReload: () => void restartWithLatestOrder(),
    },
    reviewStep: { form, onBack: () => goTo('select'), onConfirm: setToConfirm },
    confirmation: {
      details: toConfirm,
      isSubmitting: submission.isPending,
      error: submission.error,
      onCancel: () => !isSending() && closeConfirmation(),
    },
  }
}
