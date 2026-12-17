import { RadioGroup } from 'radix-ui'
import { useId, type Ref } from 'react'

type RadioCardsProps<Value extends string> = {
  labelId: string
  options: Record<Value, string>
  value: Value | undefined
  onChange: (value: Value) => void
  /** Id of the error message. Setting it marks the group as invalid. */
  errorId?: string
  /** Points at the first option, so a form can focus the group when it is invalid. */
  ref?: Ref<HTMLButtonElement>
}

/** Radio buttons whose whole card can be tapped. */
export function RadioCards<Value extends string>({
  labelId,
  options,
  value,
  onChange,
  errorId,
  ref,
}: RadioCardsProps<Value>) {
  const id = useId()
  return (
    <RadioGroup.Root
      value={value ?? ''}
      onValueChange={(next) => onChange(next as Value)}
      aria-labelledby={labelId}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
      className="grid gap-3 sm:grid-cols-2"
    >
      {(Object.entries(options) as [Value, string][]).map(([option, label], index) => (
        <label
          key={option}
          htmlFor={`${id}-${option}`}
          className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 has-data-[state=checked]:border-accent has-data-[state=checked]:bg-accent-soft ${errorId ? 'border-danger' : 'border-muted'}`}
        >
          <RadioGroup.Item
            ref={index === 0 ? ref : undefined}
            id={`${id}-${option}`}
            value={option}
            className="grid size-5 shrink-0 place-items-center rounded-full border border-muted bg-white data-[state=checked]:border-accent"
          >
            <RadioGroup.Indicator className="size-2.5 rounded-full bg-accent" />
          </RadioGroup.Item>
          {label}
        </label>
      ))}
    </RadioGroup.Root>
  )
}
