import { AppShell } from '@/components/layout/AppShell'
import { AuthProvider } from '@/features/auth/AuthProvider'

/** Root route element: auth needs the router (redirects) and wraps the whole shell. */
export function RootLayout() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}
