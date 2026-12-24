import { CircleAlertIcon, RefreshCwIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { getErrorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'

interface StateMessageProps {
  icon?: ReactNode
  /** Color of the icon bubble. */
  tone?: 'neutral' | 'destructive'
  title: string
  /** Render the title as the page heading (h1) instead of a section heading. */
  asPageHeading?: boolean
  description?: ReactNode
  action?: ReactNode
}

/** Centered empty / error / not-found message inside a card. */
export function StateMessage({
  icon,
  tone = 'neutral',
  title,
  asPageHeading = false,
  description,
  action,
}: StateMessageProps) {
  const Heading = asPageHeading ? 'h1' : 'h2'
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center sm:py-16">
        {icon ? (
          <div
            className={cn(
              'mb-1 grid size-14 place-items-center rounded-full [&_svg]:size-7',
              tone === 'destructive'
                ? 'bg-destructive/10 text-destructive dark:bg-destructive/20'
                : 'bg-primary-soft text-primary',
            )}
          >
            {icon}
          </div>
        ) : null}
        <Heading
          className={
            asPageHeading ? 'text-2xl font-bold tracking-tight' : 'text-lg font-bold tracking-tight'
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
      icon={<CircleAlertIcon aria-hidden />}
      tone="destructive"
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
