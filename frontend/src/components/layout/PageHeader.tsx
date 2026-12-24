import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** id for the h1, e.g. to label a form with the page title. */
  titleId?: string
  /** Rendered above the title inside the band, e.g. a back link. */
  before?: ReactNode
}

/**
 * Page title band: a full-width white strip under the top nav (the background bleeds to the
 * viewport edges; the content stays aligned with the page container).
 */
export function PageHeader({ title, description, actions, titleId, before }: PageHeaderProps) {
  return (
    <div className="relative isolate -mt-6 mb-6 pt-3 pb-5 before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-b before:bg-background md:pt-7 md:pb-6">
      {before}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1
            id={titleId}
            className="text-2xl font-bold tracking-tight break-words md:text-[2rem] md:leading-10"
          >
            {title}
          </h1>
          {description ? (
            <p className="text-sm text-muted-foreground md:text-base">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  )
}
