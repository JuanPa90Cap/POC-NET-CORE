import { CircleUserIcon, LogOutIcon, UserIcon } from 'lucide-react'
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

/**
 * Signed-in account dropdown. Loaded on demand by `UserMenu` so anonymous visitors do not
 * download the menu/popper code.
 */
export default function AccountMenu() {
  const { signOut } = useAuth()
  const { data: user } = useCurrentUser()
  const navigate = useNavigate()

  const handleLogout = () => {
    // Leave the current (possibly protected) page first so it does not re-route to login itself.
    void navigate('/login', { replace: true })
    signOut()
    toast.success('You have been logged out.')
  }

  const label = user?.email ?? 'Account'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`Account menu for ${label}`}>
          <CircleUserIcon aria-hidden />
          <span className="hidden max-w-48 truncate sm:inline">{label}</span>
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
