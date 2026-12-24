import { Outlet, useNavigation } from 'react-router'
import { AppHeader } from './AppHeader'
import { MobileTabBar } from './MobileTabBar'

export function AppShell() {
  const isNavigating = useNavigation().state !== 'idle'

  return (
    // overflow-x-clip contains full-bleed page header bands without creating a scroll container.
    <div className="flex min-h-svh flex-col overflow-x-clip bg-muted">
      {isNavigating ? (
        <div
          role="progressbar"
          aria-label="Loading page"
          className="fixed inset-x-0 top-0 z-50 h-0.5 bg-primary motion-safe:animate-pulse"
        />
      ) : null}
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-background px-3 py-2 text-sm font-medium shadow-md focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AppHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 md:pb-12"
      >
        <Outlet />
      </main>
      <MobileTabBar />
    </div>
  )
}
