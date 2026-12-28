import { ChevronDownIcon, LogOutIcon, UserIcon } from 'lucide-react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/features/auth/auth-context'
import { useCurrentUser } from '@/features/auth/hooks'
import { initialsFor } from './nav'

/**
 * Signed-in account dropdown. Loaded on demand by `UserMenu` so anonymous visitors do not
 * download the menu/popper code.
 */
export default function AccountMenu() {
  const { signOut } = useAuth()
  const { data: user } = useCurrentUser()
  const navigate = useNavigate()

  const handleLogout = () => {
    // Signing out synchronously lets the current page's ProtectedRoute issue its own
    // `/login?redirect=…` first; the plain `/login` navigation below is the last one, so it wins.
    flushSync(signOut)
    void navigate('/login', { replace: true })
    toast.success('You have been logged out.')
  }

  const label = user?.email ?? 'Account'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={`Account menu for ${label}`}
          className="size-11 rounded-full p-0 font-medium md:h-10 md:w-auto md:border-border md:pr-2.5 md:pl-1 md:hover:bg-muted"
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary"
          >
            {initialsFor(user?.email)}
          </span>
          <span className="hidden max-w-48 truncate md:inline">{label}</span>
          <ChevronDownIcon aria-hidden className="hidden size-4 md:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
          {label}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserIcon aria-hidden />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleLogout}>
          <LogOutIcon aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
