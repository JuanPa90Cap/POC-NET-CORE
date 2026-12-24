import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { FormAlert } from '@/components/form/FormAlert'
import { TextField } from '@/components/form/TextField'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { getErrorMessage } from '@/lib/api'
import { useRegister } from '../hooks'
import { registerSchema, type RegisterValues } from '../schemas'
import { PasswordRequirements } from './PasswordRequirements'

export function RegisterForm({ labelledBy }: { labelledBy: string }) {
  const registerMutation = useRegister()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  })
  const password = useWatch({ control, name: 'password' })

  const onSubmit = handleSubmit(({ email, password }) => {
    registerMutation.mutate({ email, password })
  })

  return (
    <form aria-labelledby={labelledBy} noValidate onSubmit={(e) => void onSubmit(e)}>
      <FieldGroup>
        <FormAlert
          message={registerMutation.isError ? getErrorMessage(registerMutation.error) : null}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          description={<PasswordRequirements value={password} />}
          {...register('password')}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={registerMutation.isPending}>
          {registerMutation.isPending ? <Spinner aria-hidden /> : null}
          Create account
        </Button>
      </FieldGroup>
    </form>
  )
}
