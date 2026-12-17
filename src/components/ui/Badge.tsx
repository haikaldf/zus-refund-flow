import type { ReactNode } from 'react'

const TONES = {
  neutral: 'bg-line text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
}

export type BadgeTone = keyof typeof TONES

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-sm font-medium whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  )
}
