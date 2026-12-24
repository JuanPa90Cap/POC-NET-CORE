import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, getErrorMessage } from '@/lib/api'
import { getCurrentUser, login, register } from './api'
import { useAuth } from './auth-context'
import { authKeys } from './query-keys'

/** Form errors are shown inline; only unexpected failures (network, 5xx) also raise a toast. */
function toastUnexpected(error: unknown): void {
  if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500) {
    toast.error(getErrorMessage(error))
  }
}

export function useCurrentUser() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => getCurrentUser(signal),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  })
}

export function useLogin() {
  const { signIn } = useAuth()
  return useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      signIn(response)
      toast.success('Welcome back!')
    },
    onError: toastUnexpected,
  })
}

export function useRegister() {
  const { signIn } = useAuth()
  return useMutation({
    mutationFn: register,
    onSuccess: (response) => {
      signIn(response)
      toast.success('Your account has been created.')
    },
    onError: toastUnexpected,
  })
}
