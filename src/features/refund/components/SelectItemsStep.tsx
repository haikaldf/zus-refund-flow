import { useId } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { ModalBody, ModalFooter } from '@/components/ui/Modal'
import type { Order } from '@/features/order/api/schema'
import { ChargeRow } from '@/features/order/components/ChargeRow'
import { OrderItemList } from '@/features/order/components/OrderItemList'
import { describeError } from '@/lib/http'
import { formatMoney } from '@/lib/money'
import { useItemSelection } from '../hooks/useItemSelection'
import type { OrderReload } from '../hooks/useRefundSteps'
import { useRefundFlow } from '../store'
import { OrderChangedAlert } from './OrderChangedAlert'
import { RefundTotal } from './RefundTotal'

type SelectItemsStepProps = {
  order: Order
  orderReload: OrderReload
  isLoading: boolean
  error: Error | null
  onNext: () => void
  onReload: () => void
}

export function SelectItemsStep({
  order,
  orderReload,
  isLoading,
  error,
  onNext,
  onReload,
}: SelectItemsStepProps) {
  const selectAllId = useId()
  const close = useRefundFlow((state) => state.close)
  const selection = useItemSelection(order)
  const isOutdated = orderReload === 'loading' || orderReload === 'failed'

  return (
    <>
      <ModalBody>
        {orderReload !== 'none' && (
          <div className="mb-4">
            <OrderChangedAlert reload={orderReload} onReload={onReload} />
          </div>
        )}
        {/* Locked while the backend prices the selection, so the quote always matches it. */}
        <fieldset disabled={isLoading || isOutdated}>
          <legend className="sr-only">Items to refund</legend>
          <div className="flex items-center gap-3 rounded-md bg-canvas px-3">
            <Checkbox
              id={selectAllId}
              checked={
                selection.coverage === 'some' ? 'indeterminate' : selection.coverage === 'all'
              }
              onToggle={selection.toggleAll}
              disabled={selection.hasNothingToSelect}
            />
            <label
              htmlFor={selectAllId}
              className="flex min-h-11 flex-1 cursor-pointer items-center font-medium"
            >
              Select all items
            </label>
          </div>

          <div className="px-3">
            <OrderItemList order={order} getControl={selection.rowControl} />
            {order.deliveryFee && (
              <div className="border-t border-line py-1.5">
                <ChargeRow
                  name="Delivery fee"
                  detail="(optional)"
                  price={formatMoney(order.deliveryFee.price, order)}
                  status={order.deliveryFee.status}
                  control={selection.deliveryControl}
                />
              </div>
            )}
          </div>
        </fieldset>
      </ModalBody>

      <ModalFooter>
        {error && (
          <div className="mb-4">
            <Alert tone="danger" title="The refund amount couldn’t be checked">
              {describeError(error)} Select Next to try again.
            </Alert>
          </div>
        )}
        <div className="px-3">
          <RefundTotal
            order={order}
            amount={selection.amount}
            isFullRefund={selection.coverage === 'all'}
            includesDeliveryFee={selection.includesDeliveryFee}
          />
        </div>
        {selection.hasOnlyFreeItems && (
          <p className="mt-1 px-3 text-muted">
            The selected items are free, so there is nothing to pay back.
          </p>
        )}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={onNext}
            disabled={selection.amount === 0 || isOutdated}
            isLoading={isLoading}
          >
            {isLoading ? 'Checking amount…' : 'Next'}
          </Button>
        </div>
      </ModalFooter>
    </>
  )
}
