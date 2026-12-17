import { useId } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import type { PaymentStatus } from '../api/schema'

export type RowControl = {
  checked: boolean
  onToggle: () => void
  /** Why the row can't be changed right now. Giving a reason locks the row. */
  lockedReason?: string
}

type ChargeRowProps = {
  name: string
  /** Quieter text after the name, e.g. "1 of 2". */
  detail?: string
  /** Names the unit an add-on belongs to, for screen readers. */
  belongsTo?: string
  price: string
  status?: PaymentStatus
  control?: RowControl
}

/** One charge: name on the left, price in the shared right-hand column, checkbox when selectable. */
export function ChargeRow({
  name,
  detail,
  belongsTo,
  price,
  status = 'paid',
  control,
}: ChargeRowProps) {
  const id = useId()
  const noteId = useId()
  const refunded = status === 'refunded'
  const locked = refunded || Boolean(control?.lockedReason)

  // The spaces stay outside the spans: inside, they are dropped from the checkbox's spoken name.
  const label = (
    <>
      {name} {detail && <span className="text-muted">{detail}</span>}
      {belongsTo && <span className="sr-only">for {belongsTo}</span>}
    </>
  )

  return (
    // Rows with a checkbox are tall enough to tap. Read-only rows are tighter, so more fits on screen.
    <div className={`flex items-center gap-3 ${control ? 'min-h-11' : 'min-h-8'}`}>
      {control && (
        <Checkbox
          id={id}
          checked={control.checked && !refunded}
          onToggle={control.onToggle}
          disabled={locked}
          describedBy={locked ? noteId : undefined}
        />
      )}
      {control ? (
        <label
          htmlFor={id}
          className={`flex min-h-11 min-w-0 flex-1 items-center py-1.5 ${locked ? 'cursor-not-allowed' : 'cursor-pointer'} ${refunded ? 'text-muted' : ''}`}
        >
          <span>{label}</span>
        </label>
      ) : (
        <p className={`min-w-0 flex-1 py-0.5 ${refunded ? 'text-muted' : ''}`}>{label}</p>
      )}
      {refunded ? (
        <span id={noteId}>
          <Badge>Refunded</Badge>
        </span>
      ) : (
        control?.lockedReason && (
          <span id={noteId} className="text-sm text-muted">
            {control.lockedReason}
          </span>
        )
      )}
      <p
        className={`w-24 shrink-0 text-right tabular-nums ${refunded ? 'text-muted line-through' : ''}`}
      >
        {price}
      </p>
    </div>
  )
}
