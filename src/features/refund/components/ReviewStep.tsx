import type { UseFormReturn } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { ModalBody, ModalFooter } from '@/components/ui/Modal'
import type { Order } from '@/features/order/api/schema'
import type { RefundQuote } from '../api/schema'
import type { RefundDetails } from '../details'
import { itemCoverage } from '../rules/calculation'
import type { RefundSelection } from '../rules/selection'
import { RefundDetailsFields } from './RefundDetailsFields'
import { RefundPreview } from './RefundPreview'
import { RefundTotal } from './RefundTotal'

type ReviewStepProps = {
  order: Order
  /** What the quote is for. Not the live selection, which the quote doesn't cover. */
  selection: RefundSelection
  quote: RefundQuote
  form: UseFormReturn<RefundDetails>
  onBack: () => void
  onConfirm: (details: RefundDetails) => void
}

export function ReviewStep({ order, selection, quote, form, onBack, onConfirm }: ReviewStepProps) {
  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(onConfirm)(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <ModalBody>
        <div className="px-3">
          <RefundPreview order={order} lines={quote.lines} />

          <div className="mt-4 border-t border-line pt-5">
            <RefundDetailsFields form={form} />
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <div className="px-3">
          <RefundTotal
            order={order}
            amount={quote.amount}
            isFullRefund={itemCoverage(order, selection) === 'all'}
            includesDeliveryFee={selection.deliveryFee}
          />
        </div>
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={onBack}>
            Back
          </Button>
          <Button type="submit">Confirm</Button>
        </div>
      </ModalFooter>
    </form>
  )
}
