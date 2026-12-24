import { lazy, Suspense } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

const AccountMenu = lazy(() => import('./AccountMenu'))

export function UserMenu() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return (
      <div className="flex items-center gap-1 sm:gap-2">
        <Button asChild variant="ghost">
          <Link to="/login">Log in</Link>
        </Button>
        <Button asChild>
          <Link to="/register">Register</Link>
        </Button>
      </div>
    )
  }

  return (
    <Suspense
      fallback={
        <span
          aria-hidden
          className="block size-11 animate-pulse rounded-full bg-muted md:h-10 md:w-48"
        />
      }
    >
      <AccountMenu />
    </Suspense>
  )
}
