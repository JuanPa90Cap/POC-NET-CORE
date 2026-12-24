import { type ComponentProps, type ReactNode, useId } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type TextFieldProps = Omit<ComponentProps<typeof Input>, 'id' | 'prefix'> & {
  label: string
  error?: string
  /** Extra help rendered below the input and linked via aria-describedby. */
  description?: ReactNode
  /** Decorative text inside the control before / after the value, e.g. "$" or "units". */
  prefix?: string
  suffix?: string
}

/** Labelled input wired for accessibility: aria-invalid plus a described-by error/help text. */
export function TextField({
  label,
  error,
  description,
  prefix,
  suffix,
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const descriptionId = `${id}-description`
  const describedBy =
    [error ? errorId : null, description ? descriptionId : null].filter(Boolean).join(' ') ||
    undefined
  const hasAffix = Boolean(prefix ?? suffix)

  const input = (
    <Input
      id={id}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={cn(
        hasAffix &&
          'h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-1 focus-visible:outline-none aria-invalid:ring-0 dark:bg-transparent',
        className,
      )}
      {...inputProps}
    />
  )

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {hasAffix ? (
        <div className="flex h-10 items-center overflow-hidden rounded-lg border border-input bg-background has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-3 has-[[aria-invalid=true]]:ring-destructive/20 dark:bg-input/30">
          {prefix ? (
            <span aria-hidden className="pl-3 text-sm text-muted-foreground">
              {prefix}
            </span>
          ) : (
            <span className="pl-2" />
          )}
          {input}
          {suffix ? (
            <span aria-hidden className="pr-3 text-sm text-muted-foreground">
              {suffix}
            </span>
          ) : (
            <span className="pr-2" />
          )}
        </div>
      ) : (
        input
      )}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
    </Field>
  )
}
