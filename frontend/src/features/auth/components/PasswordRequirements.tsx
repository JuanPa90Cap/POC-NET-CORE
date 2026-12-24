import { CheckIcon, CircleIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PASSWORD_RULES } from '../schemas'

export function PasswordRequirements({ value }: { value: string }) {
  return (
    <ul className="grid gap-1 text-xs sm:grid-cols-2">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(value)
        return (
          <li
            key={rule.id}
            className={cn(
              'flex items-center gap-1.5',
              met ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
            )}
          >
            {met ? (
              <CheckIcon aria-hidden className="size-3.5" />
            ) : (
              <CircleIcon aria-hidden className="size-3" />
            )}
            {rule.label}
            <span className="sr-only">{met ? ' (met)' : ' (not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
