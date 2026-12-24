import { RefreshCwIcon } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { FormAlert } from '@/components/form/FormAlert'
import { initialsFor } from '@/components/layout/nav'
import { getErrorMessage } from '@/lib/api'
import { useCurrentUser } from '../hooks'

export function ProfilePage() {
  const { data, error, isPending, isError, refetch, isFetching } = useCurrentUser()

  return (
    <>
      <title>Profile · PocNet</title>
      <PageHeader title="Profile" description="Details of the account you are signed in with." />
      <Card className="max-w-2xl gap-0 py-0">
        <CardHeader className="flex items-center gap-4 border-b px-6 py-5">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-base font-bold text-primary"
          >
            {data ? initialsFor(data.email) : null}
          </span>
          <div className="grid gap-0.5">
            <CardTitle className="text-base font-bold">Account</CardTitle>
            <CardDescription>
              Information returned by the API for your access token.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-6 py-6">
          {isPending ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner aria-hidden />
              <span role="status">Loading profile…</span>
            </p>
          ) : isError ? (
            <div className="flex flex-col items-start gap-3">
              <FormAlert message={getErrorMessage(error)} />
              <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
                <RefreshCwIcon aria-hidden />
                Try again
              </Button>
            </div>
          ) : (
            <dl className="grid gap-4 text-sm sm:grid-cols-[8rem_1fr]">
              <dt className="font-medium text-muted-foreground">Email</dt>
              <dd className="break-all">{data.email}</dd>
              <dt className="font-medium text-muted-foreground">User ID</dt>
              <dd className="font-mono text-xs break-all sm:text-sm">{data.userId}</dd>
            </dl>
          )}
        </CardContent>
      </Card>
    </>
  )
}
