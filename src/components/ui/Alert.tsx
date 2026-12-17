import type { ReactNode } from 'react'

const TONES = {
  danger: 'border-danger/30 bg-danger-soft text-danger',
  warning: 'border-warning/30 bg-warning-soft text-warning',
  success: 'border-success/30 bg-success-soft text-success',
}

type AlertProps = {
  tone: keyof typeof TONES
  title: string
  children?: ReactNode
  action?: ReactNode
}

/** Announced by screen readers. Success waits its turn, problems interrupt. */
export function Alert({ tone, title, children, action }: AlertProps) {
  return (
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 ${TONES[tone]}`}
    >
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 text-ink">{children}</div>}
      </div>
      {action}
    </div>
  )
}
