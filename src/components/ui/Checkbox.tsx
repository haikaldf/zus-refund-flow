import { Checkbox as RadixCheckbox } from 'radix-ui'
import { CheckIcon, MinusIcon } from './icons'

type CheckboxProps = {
  id: string
  checked: boolean | 'indeterminate'
  onToggle: () => void
  disabled?: boolean
  describedBy?: string
}

/** Pair it with a `<label htmlFor={id}>`, which is also what makes it big enough to tap. */
export function Checkbox({ id, checked, onToggle, disabled, describedBy }: CheckboxProps) {
  return (
    <RadixCheckbox.Root
      id={id}
      checked={checked}
      onCheckedChange={onToggle}
      disabled={disabled}
      aria-describedby={describedBy}
      className="grid size-5 shrink-0 place-items-center rounded border border-muted bg-white text-white disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent data-[state=unchecked]:disabled:bg-line"
    >
      <RadixCheckbox.Indicator>
        {checked === 'indeterminate' ? <MinusIcon /> : <CheckIcon />}
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  )
}
