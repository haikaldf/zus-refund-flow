import { useId } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { RadioCards } from '@/components/ui/RadioCards'
import { Select } from '@/components/ui/Select'
import { CHANNEL_LABELS, REASON_LABELS, type RefundDetails } from '../details'

/** Why the refund is made and where the money goes. */
export function RefundDetailsFields({ form }: { form: UseFormReturn<RefundDetails> }) {
  const id = useId()
  const { errors } = form.formState

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor={`${id}-reason`} className="mb-1.5 block font-medium">
          Reason
        </label>
        <Controller
          control={form.control}
          name="reason"
          render={({ field }) => (
            <Select
              ref={field.ref}
              id={`${id}-reason`}
              options={REASON_LABELS}
              value={field.value}
              onChange={field.onChange}
              placeholder="Choose a reason"
              errorId={errors.reason && `${id}-reason-error`}
            />
          )}
        />
        <FieldError id={`${id}-reason-error`} message={errors.reason?.message} />
      </div>

      <div>
        <p id={`${id}-channel`} className="mb-1.5 font-medium">
          Refund to
        </p>
        <Controller
          control={form.control}
          name="channel"
          render={({ field }) => (
            <RadioCards
              ref={field.ref}
              labelId={`${id}-channel`}
              options={CHANNEL_LABELS}
              value={field.value}
              onChange={field.onChange}
              errorId={errors.channel && `${id}-channel-error`}
            />
          )}
        />
        <FieldError id={`${id}-channel-error`} message={errors.channel?.message} />
      </div>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-danger">
      {message}
    </p>
  )
}
