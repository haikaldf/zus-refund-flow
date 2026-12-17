import { Select as RadixSelect } from 'radix-ui'
import type { Ref } from 'react'
import { CheckIcon, ChevronDownIcon } from './icons'

type SelectProps<Value extends string> = {
  id: string
  options: Record<Value, string>
  value: Value | undefined
  onChange: (value: Value) => void
  placeholder: string
  /** Id of the error message. Setting it marks the field as invalid. */
  errorId?: string
  ref?: Ref<HTMLButtonElement>
}

export function Select<Value extends string>({
  id,
  options,
  value,
  onChange,
  placeholder,
  errorId,
  ref,
}: SelectProps<Value>) {
  return (
    <RadixSelect.Root value={value ?? ''} onValueChange={(next) => onChange(next as Value)}>
      <RadixSelect.Trigger
        ref={ref}
        id={id}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        className="flex min-h-11 w-full items-center justify-between rounded-md border border-muted bg-white px-3 text-left aria-invalid:border-danger data-placeholder:text-muted"
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDownIcon />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={4}
          className="w-(--radix-select-trigger-width) rounded-md border border-line bg-white p-1 shadow-lg"
        >
          <RadixSelect.Viewport>
            {(Object.entries(options) as [Value, string][]).map(([option, label]) => (
              <RadixSelect.Item
                key={option}
                value={option}
                className="flex min-h-11 cursor-pointer items-center justify-between rounded px-2 outline-none data-highlighted:bg-accent-soft"
              >
                <RadixSelect.ItemText>{label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator>
                  <CheckIcon />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  )
}
