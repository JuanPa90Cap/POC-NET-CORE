import { useId } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth-context'
import { AuthCard } from '../components/AuthCard'
import { LoginForm } from '../components/LoginForm'
import { getSafeRedirect } from '../redirect'

export function LoginPage() {
  const titleId = useId()
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const redirectParam = searchParams.get('redirect')

  // Covers both a successful login and visiting /login while already signed in.
  if (isAuthenticated) return <Navigate to={getSafeRedirect(redirectParam)} replace />

  const registerHref = redirectParam
    ? `/register?redirect=${encodeURIComponent(redirectParam)}`
    : '/register'

  return (
    <>
      <title>Log in · PocNet</title>
      <AuthCard
        titleId={titleId}
        title="Log in"
        description="Enter your email and password to access your account."
        footer={
          <p>
            Don&apos;t have an account?{' '}
            <Link
              to={registerHref}
              className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        }
      >
        <LoginForm labelledBy={titleId} />
      </AuthCard>
    </>
  )
}
