import { CircleUserIcon } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

const AccountMenu = lazy(() => import('./AccountMenu'))

export function UserMenu() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/login">Log in</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/register">Register</Link>
        </Button>
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <Button variant="ghost" size="sm" disabled aria-hidden tabIndex={-1}>
          <CircleUserIcon aria-hidden />
        </Button>
      }
    >
      <AccountMenu />
    </Suspense>
  )
}
