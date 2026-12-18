import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import type { Order } from '@/features/order/api/schema'
import { formatMoney } from '@/lib/money'
import { createKeySource, type KeySource } from '../api/idempotency'
import { useIsSendingRefund } from '../api/refund'
import type { CompletedRefund } from '../details'
import { useRefundSteps } from '../hooks/useRefundSteps'
import { useRefundFlow } from '../store'
import { ConfirmRefundDialog } from './ConfirmRefundDialog'
import { ReviewStep } from './ReviewStep'
import { SelectItemsStep } from './SelectItemsStep'

const STEPS = {
  select: { title: 'Select items to refund', number: 1 },
  review: { title: 'Review refund', number: 2 },
}

type RefundModalProps = {
  order: Order
  /** Called after the refund went through and every dialog is closed. */
  onRefunded: (refund: CompletedRefund) => void
}

export function RefundModal({ order, onRefunded }: RefundModalProps) {
  const { isOpen, step, close } = useRefundFlow()
  const { title, number } = STEPS[step]
  const isSending = useIsSendingRefund(order.orderId)
  // Kept here, not in the steps, so closing the modal after a timeout and sending the same refund
  // again still uses the same key.
  const [keyFor] = useState(() => createKeySource())

  return (
    <Modal
      open={isOpen}
      onClose={() => !isSending() && close()}
      title={title}
      description={`Order ${order.orderId}, step ${number} of 2`}
    >
      <RefundSteps order={order} onRefunded={onRefunded} keyFor={keyFor} />
    </Modal>
  )
}

/**
 * Holds what both steps share. It lives inside the modal, so closing the modal discards the quote
 * and the form, while going back a step keeps them.
 */
function RefundSteps({ order, onRefunded, keyFor }: RefundModalProps & { keyFor: KeySource }) {
  const { quoted, submit, selectStep, reviewStep, confirmation } = useRefundSteps({
    order,
    onRefunded,
    keyFor,
  })

  if (!quoted) return <SelectItemsStep order={order} {...selectStep} />

  return (
    <>
      <ReviewStep order={order} {...quoted} {...reviewStep} />
      <ConfirmRefundDialog
        {...confirmation}
        amount={formatMoney(quoted.quote.amount, order)}
        onConfirm={(details) => submit({ ...quoted, details })}
      />
    </>
  )
}
