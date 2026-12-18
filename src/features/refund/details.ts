import { z } from 'zod'
import {
  refundChannelSchema,
  refundReasonSchema,
  type RefundChannel,
  type RefundReason,
  type RefundResult,
} from './api/schema'

export const REASON_LABELS: Record<RefundReason, string> = {
  wrong_item: 'Wrong item',
  missing_item: 'Missing item',
  quality_issue: 'Quality issue',
  late_delivery: 'Late delivery',
  other: 'Other',
}

export const CHANNEL_LABELS: Record<RefundChannel, string> = {
  original_payment_method: 'Original payment method',
  in_app_credit: 'In-app credit',
}

/** The step 2 form. Nothing is preselected, so staff always choose both themselves. */
export const refundDetailsSchema = z.object({
  reason: z.enum(refundReasonSchema.options, 'Choose a reason.'),
  channel: z.enum(refundChannelSchema.options, 'Choose where the refund goes.'),
})

export type RefundDetails = z.infer<typeof refundDetailsSchema>

/** What staff are told once the refund went through. */
export type CompletedRefund = Pick<RefundResult, 'amount' | 'currency'> &
  Pick<RefundDetails, 'channel'>
