import { useQueryClient } from '@tanstack/react-query'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { setUnauthorizedHandler } from '@/lib/api'
import { msUntilExpiry, sessionStore } from '@/lib/session/session-store'
import { AuthContext, type AuthContextValue } from './auth-context'
import { authKeys } from './query-keys'
import { buildLoginPath } from './redirect'
import type { AuthResponse } from './types'

/** setTimeout stores delays as a signed 32-bit integer. */
const MAX_TIMEOUT_MS = 2_147_483_647
const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, sessionStore.get)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  // Never keep another user's data around once the session ends.
  useEffect(() => {
    if (!session) queryClient.removeQueries({ queryKey: authKeys.all })
  }, [session, queryClient])

  // Auto-logout when the token expires.
  useEffect(() => {
    if (!session) return
    const timeout = window.setTimeout(
      () => {
        sessionStore.clear()
        toast.info(SESSION_EXPIRED_MESSAGE)
      },
      Math.min(Math.max(msUntilExpiry(session), 0), MAX_TIMEOUT_MS),
    )
    return () => {
      window.clearTimeout(timeout)
    }
  }, [session])

  // The API client clears the session on 401; send the user to login and back afterwards.
  useEffect(
    () =>
      setUnauthorizedHandler(() => {
        toast.error(SESSION_EXPIRED_MESSAGE)
        const { pathname, search } = locationRef.current
        if (pathname === '/login') return
        void navigate(buildLoginPath(pathname + search), { replace: true })
      }),
    [navigate],
  )

  const signIn = useCallback((response: AuthResponse) => {
    sessionStore.set({ accessToken: response.accessToken, expiresAtUtc: response.expiresAtUtc })
  }, [])

  const signOut = useCallback(() => {
    sessionStore.clear()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ session, isAuthenticated: session !== null, signIn, signOut }),
    [session, signIn, signOut],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
