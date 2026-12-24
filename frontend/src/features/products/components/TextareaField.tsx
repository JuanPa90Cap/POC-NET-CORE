import { type ComponentProps, type ReactNode, useId } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, 'id'> & {
  label: string
  error?: string
  description?: ReactNode
}

/** Textarea counterpart of `TextField`: label, aria-invalid and described-by error/help text. */
export function TextareaField({ label, error, description, ...props }: TextareaFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const descriptionId = `${id}-description`
  const describedBy =
    [error ? errorId : null, description ? descriptionId : null].filter(Boolean).join(' ') ||
    undefined

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
    </Field>
  )
}
