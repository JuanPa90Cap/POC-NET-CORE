import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth-context'
import { buildLoginPath } from '../redirect'

/** Renders its children (or nested routes) only for authenticated users. */
export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to={buildLoginPath(location.pathname + location.search)} replace />
  }
  return children ?? <Outlet />
}
