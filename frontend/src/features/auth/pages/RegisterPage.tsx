import { useId } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth-context'
import { AuthCard } from '../components/AuthCard'
import { RegisterForm } from '../components/RegisterForm'
import { getSafeRedirect } from '../redirect'

export function RegisterPage() {
  const titleId = useId()
  const { isAuthenticated } = useAuth()
  const [searchParams] = useSearchParams()
  const redirectParam = searchParams.get('redirect')

  if (isAuthenticated) return <Navigate to={getSafeRedirect(redirectParam)} replace />

  const loginHref = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectParam)}`
    : '/login'

  return (
    <>
      <title>Create account · PocNet</title>
      <AuthCard
        titleId={titleId}
        title="Create account"
        description="Register with your email to start managing products."
        footer={
          <p>
            Already have an account?{' '}
            <Link
              to={loginHref}
              className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>
        }
      >
        <RegisterForm labelledBy={titleId} />
      </AuthCard>
    </>
  )
}
