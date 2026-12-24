import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { FormAlert } from '@/components/form/FormAlert'
import { TextField } from '@/components/form/TextField'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { DESCRIPTION_MAX_LENGTH, productFormSchema, type ProductFormValues } from '../schemas'
import type { ProductInput } from '../types'
import { TextareaField } from './TextareaField'

interface ProductFormProps {
  labelledBy: string
  defaultValues: ProductFormValues
  submitLabel: string
  cancelTo: string
  isPending: boolean
  /** Server-side error (problem `detail`) shown above the fields. */
  errorMessage: string | null
  onSubmit: (input: ProductInput) => void
}

/** Shared create/edit form. Validation mirrors the API rules; the API stays authoritative. */
export function ProductForm({
  labelledBy,
  defaultValues,
  submitLabel,
  cancelTo,
  isPending,
  errorMessage,
  onSubmit,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues, unknown, ProductInput>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  })

  const submit = handleSubmit((input) => {
    onSubmit(input)
  })

  return (
    <form aria-labelledby={labelledBy} noValidate onSubmit={(e) => void submit(e)}>
      <FieldGroup>
        <FormAlert message={errorMessage} />
        <TextField
          label="Name"
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextareaField
          label="Description"
          rows={4}
          error={errors.description?.message}
          description={`Optional. Up to ${DESCRIPTION_MAX_LENGTH.toLocaleString('en-US')} characters.`}
          {...register('description')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Price"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            error={errors.price?.message}
            description="In USD, up to 2 decimal places."
            {...register('price')}
          />
          <TextField
            label="Stock"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            error={errors.stock?.message}
            description="Units available."
            {...register('stock')}
          />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline">
            <Link to={cancelTo}>Cancel</Link>
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? <Spinner aria-hidden /> : null}
            {submitLabel}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
