import { LayoutGridIcon, PlusIcon, UserIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'
import { cn } from '@/lib/utils'
import { isCreateProduct, isProductsSection, isProfile } from './nav'

/** Bottom navigation for phones (< 768px): thumb-reachable, labelled, 56px-tall targets. */
export function MobileTabBar() {
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()

  // Every tab requires login; anonymous visitors use the header's Log in / Register instead.
  if (!isAuthenticated) return null

  const items = [
    {
      to: '/products',
      label: 'Products',
      icon: LayoutGridIcon,
      active: isProductsSection(pathname) && !isCreateProduct(pathname),
      primary: false,
    },
    {
      to: '/products/new',
      label: 'New product',
      icon: PlusIcon,
      active: isCreateProduct(pathname),
      primary: true,
    },
    {
      to: '/profile',
      label: 'Profile',
      icon: UserIcon,
      active: isProfile(pathname),
      primary: false,
    },
  ]

  return (
    <nav
      aria-label="Main (mobile)"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/85 md:hidden"
    >
      <ul className="mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-1 px-2 py-1.5">
        {items.map(({ to, label, icon: Icon, active, primary }) => (
          <li key={to}>
            <Link
              to={to}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium transition-colors',
                active ? 'text-primary' : primary ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {primary ? (
                <span className="grid size-7 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Icon aria-hidden className="size-4" />
                </span>
              ) : (
                <Icon aria-hidden className="size-5" />
              )}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
