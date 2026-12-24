import { CircleAlertIcon, RefreshCwIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { getErrorMessage } from '@/lib/api'

interface StateMessageProps {
  icon?: ReactNode
  title: string
  /** Render the title as the page heading (h1) instead of a section heading. */
  asPageHeading?: boolean
  description?: ReactNode
  action?: ReactNode
}

/** Centered empty / error / not-found message inside a card. */
export function StateMessage({
  icon,
  title,
  asPageHeading = false,
  description,
  action,
}: StateMessageProps) {
  const Heading = asPageHeading ? 'h1' : 'h2'
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        {icon}
        <Heading
          className={
            asPageHeading ? 'text-2xl font-semibold tracking-tight' : 'text-lg font-semibold'
          }
        >
          {title}
        </Heading>
        {description ? (
          <div className="max-w-md text-sm text-muted-foreground">{description}</div>
        ) : null}
        {action ? <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div> : null}
      </CardContent>
    </Card>
  )
}

interface QueryErrorProps {
  title: string
  error: unknown
  onRetry: () => void
  isRetrying: boolean
}

export function QueryError({ title, error, onRetry, isRetrying }: QueryErrorProps) {
  return (
    <StateMessage
      icon={<CircleAlertIcon aria-hidden className="size-10 text-destructive" />}
      title={title}
      description={<p role="alert">{getErrorMessage(error)}</p>}
      action={
        <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
          {isRetrying ? <Spinner aria-hidden /> : <RefreshCwIcon aria-hidden />}
          Try again
        </Button>
      }
    />
  )
}
