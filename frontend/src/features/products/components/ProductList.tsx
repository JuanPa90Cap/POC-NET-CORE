import { Link } from 'react-router'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { formatDate, formatPrice } from '../format'
import type { Product } from '../types'
import { StockLabel } from './StockLabel'

interface ProductListProps {
  products: Product[]
  /** True while the next page loads; the current page stays visible but dimmed. */
  isUpdating?: boolean
}

const productHref = (product: Product) => `/products/${product.id}`

/** Table on wide screens, stacked cards on narrow ones. */
export function ProductList({ products, isUpdating = false }: ProductListProps) {
  return (
    <div
      aria-busy={isUpdating || undefined}
      className={cn('transition-opacity', isUpdating && 'opacity-60')}
    >
      <Card className="hidden py-0 md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/2 pl-4">Name</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="pr-4 text-right">Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="max-w-0 pl-4">
                  <Link
                    to={productHref(product)}
                    className="block truncate font-medium underline-offset-4 outline-none hover:underline focus-visible:underline"
                  >
                    {product.name}
                  </Link>
                  {product.description ? (
                    <p className="truncate text-xs text-muted-foreground">{product.description}</p>
                  ) : null}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPrice(product.price)}
                </TableCell>
                <TableCell className="text-right">
                  <StockLabel stock={product.stock} />
                </TableCell>
                <TableCell className="pr-4 text-right text-muted-foreground">
                  <time dateTime={product.createdAtUtc}>{formatDate(product.createdAtUtc)}</time>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <ul aria-label="Products" className="grid gap-3 md:hidden">
        {products.map((product) => (
          <li key={product.id}>
            <Card className="relative py-4 transition-colors focus-within:ring-3 focus-within:ring-ring/50 hover:bg-muted/40">
              <CardContent className="flex flex-col gap-2 px-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={productHref(product)}
                    className="min-w-0 truncate font-medium outline-none after:absolute after:inset-0"
                  >
                    {product.name}
                  </Link>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatPrice(product.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                  <StockLabel stock={product.stock} suffix="in stock" />
                  <time dateTime={product.createdAtUtc}>{formatDate(product.createdAtUtc)}</time>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
