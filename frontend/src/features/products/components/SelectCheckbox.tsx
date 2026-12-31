import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface SelectCheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'onChange'> {
  /** Shown as a dash and exposed as `aria-checked="mixed"` (some, not all, selected). */
  indeterminate?: boolean
  onCheckedChange: (checked: boolean) => void
}

/** Native checkbox (no shadcn checkbox in this project) styled to match the theme. */
export function SelectCheckbox({
  indeterminate = false,
  onCheckedChange,
  className,
  ...props
}: SelectCheckboxProps) {
  return (
    <input
      {...props}
      type="checkbox"
      ref={(element) => {
        if (element) element.indeterminate = indeterminate
      }}
      onChange={(event) => {
        onCheckedChange(event.target.checked)
      }}
      className={cn(
        'size-4 shrink-0 cursor-pointer rounded accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    />
  )
}
