import { BoxesIcon, LayoutGridIcon, UserIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/utils'
import { isProductsSection, isProfile } from './nav'
import { UserMenu } from './UserMenu'

const NAV_ITEMS = [
  { to: '/products', label: 'Products', icon: LayoutGridIcon, isActive: isProductsSection },
  { to: '/profile', label: 'Profile', icon: UserIcon, isActive: isProfile },
] as const

export function AppHeader() {
  const { pathname } = useLocation()
  // Every nav destination requires login; anonymous visitors only get Log in / Register.
  const { isAuthenticated } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 pr-2 pl-4 sm:px-6 md:h-16 md:gap-7">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-lg text-[1.0625rem] font-semibold tracking-tight"
        >
          <span className="grid size-8 place-items-center rounded-[9px] bg-primary text-primary-foreground">
            <BoxesIcon aria-hidden className="size-[18px]" />
          </span>
          PocNet
        </Link>
        {isAuthenticated ? (
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon, isActive }) => {
                const active = isActive(pathname)
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors',
                        active ? 'bg-primary-soft text-primary' : 'text-foreground hover:bg-muted',
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        ) : null}
        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
