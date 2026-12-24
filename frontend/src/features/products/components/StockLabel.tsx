import { Badge } from '@/components/ui/badge'

/** Stock count, or an "Out of stock" badge when nothing is left. */
export function StockLabel({ stock, suffix }: { stock: number; suffix?: string }) {
  if (stock === 0) return <Badge variant="secondary">Out of stock</Badge>
  return (
    <span className="tabular-nums">
      {suffix ? `${stock.toLocaleString('en-US')} ${suffix}` : stock.toLocaleString('en-US')}
    </span>
  )
}
