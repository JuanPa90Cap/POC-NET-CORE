import { cn } from '@/lib/utils'
import { getStockStatus, STOCK_STATUS_LABEL, type StockStatus } from '../stock'

const STATUS_STYLES: Record<StockStatus, { badge: string; dot: string }> = {
  in: { badge: 'bg-primary-soft text-primary', dot: 'bg-primary' },
  low: {
    badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  out: {
    badge: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
    dot: 'bg-transparent ring-2 ring-current ring-inset',
  },
}

/** Stock status pill: always a text label next to the colored dot, never color alone. */
export function StockBadge({ stock, className }: { stock: number; className?: string }) {
  const status = getStockStatus(stock)
  const styles = STATUS_STYLES[status]
  return (
    <span
      data-stock-status={status}
      className={cn(
        'inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
        styles.badge,
        className,
      )}
    >
      <span aria-hidden className={cn('size-2 rounded-full', styles.dot)} />
      {STOCK_STATUS_LABEL[status]}
    </span>
  )
}

/** Unit count, e.g. "7 in stock"; nothing when the product is out of stock (the badge says so). */
export function StockCount({ stock, className }: { stock: number; className?: string }) {
  if (stock <= 0) return null
  return (
    <span
      className={cn('tabular-nums', className)}
    >{`${stock.toLocaleString('en-US')} in stock`}</span>
  )
}
