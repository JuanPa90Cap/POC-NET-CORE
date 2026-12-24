import { createContext, useContext } from 'react'
import type { Session } from '@/lib/session/session-store'
import type { AuthResponse } from './types'

export interface AuthContextValue {
  session: Session | null
  isAuthenticated: boolean
  /** Stores the token returned by login/register (memory + sessionStorage). */
  signIn: (response: AuthResponse) => void
  /** Clears the token from memory and sessionStorage. */
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within <AuthProvider>.')
  return value
}
