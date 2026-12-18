import { create } from 'zustand'
import { EMPTY_SELECTION, type RefundSelection } from './rules/selection'

export type RefundStep = 'select' | 'review'

/**
 * Where staff are in the refund flow and what they ticked. The order itself stays in TanStack
 * Query: anything about amounts is worked out from the two together.
 */
type RefundFlowState = {
  isOpen: boolean
  step: RefundStep
  selection: RefundSelection
  open: () => void
  close: () => void
  goTo: (step: RefundStep) => void
  updateSelection: (update: (selection: RefundSelection) => RefundSelection) => void
}

const START = { isOpen: false, step: 'select' as const, selection: EMPTY_SELECTION }

export const useRefundFlow = create<RefundFlowState>()((set) => ({
  ...START,
  open: () => set({ ...START, isOpen: true }),
  close: () => set(START),
  goTo: (step) => set({ step }),
  updateSelection: (update) => set(({ selection }) => ({ selection: update(selection) })),
}))
