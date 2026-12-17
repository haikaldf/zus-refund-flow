import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'bg-accent text-white hover:bg-accent-strong',
  secondary: 'border border-line bg-white text-ink hover:bg-canvas',
}

type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & {
  variant?: keyof typeof VARIANTS
  /** Ignores clicks but stays focusable, so keyboard users don't lose their place while waiting. */
  isLoading?: boolean
}

/** At least 44px tall, so it is easy to tap on a tablet. */
export function Button({
  variant = 'primary',
  type = 'button',
  isLoading = false,
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={isLoading || undefined}
      onClick={isLoading ? (event) => event.preventDefault() : onClick}
      className={`inline-flex min-h-11 items-center justify-center rounded-md px-5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-wait aria-disabled:opacity-60 ${VARIANTS[variant]}`}
      {...props}
    />
  )
}
