import { CircleAlertIcon } from 'lucide-react'

/** Form-level error (e.g. the server's problem `detail`), announced to assistive technology. */
export function FormAlert({ message }: { message: string | null | undefined }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-l-4 border-destructive bg-background px-3 py-2 text-sm text-foreground"
    >
      <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p>{message}</p>
    </div>
  )
}
