import { Spinner } from '@/components/ui/spinner'

/** Full-page placeholder shown while the first route chunk loads. */
export function PageLoading() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30">
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner aria-hidden />
        Loading…
      </p>
    </div>
  )
}
