import { PencilIcon } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { formatDate, formatPrice } from '../format'
import type { Product } from '../types'
import { SelectCheckbox } from './SelectCheckbox'
import { StockBadge, StockCount } from './StockLabel'

export interface ProductSelection {
  selectedIds: ReadonlySet<string>
  onToggle: (id: string, selected: boolean) => void
}

interface ProductListProps {
  products: Product[]
  /** Shows a per-card "Edit" shortcut (signed-in users only). */
  canEdit?: boolean
  /** True while the next page loads; the current page stays visible but dimmed. */
  isUpdating?: boolean
  /** Adds a "Select <name>" checkbox to each card (disabled while updating). */
  selection?: ProductSelection
}

/** Responsive card grid: 1 column on phones, 2 on tablets, 3–4 on desktop. */
export function ProductList({
  products,
  canEdit = false,
  isUpdating = false,
  selection,
}: ProductListProps) {
  return (
    <ul
      aria-label="Products"
      aria-busy={isUpdating || undefined}
      className={cn(
        'grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4',
        isUpdating && 'opacity-60',
      )}
    >
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard
            product={product}
            canEdit={canEdit}
            selection={selection}
            selectionDisabled={isUpdating}
          />
        </li>
      ))}
    </ul>
  )
}

function ProductCard({
  product,
  canEdit,
  selection,
  selectionDisabled,
}: {
  product: Product
  canEdit: boolean
  selection: ProductSelection | undefined
  selectionDisabled: boolean
}) {
  const headingId = useId()
  const selected = selection?.selectedIds.has(product.id) ?? false

  return (
    <article
      aria-labelledby={headingId}
      className={cn(
        'relative flex h-full flex-col gap-2 rounded-lg bg-card p-4 text-card-foreground shadow-sm ring-1 ring-border transition-shadow',
        'hover:shadow-md hover:ring-primary has-[[data-card-link]:focus-visible]:shadow-md',
        selected && 'ring-2 ring-primary',
        // The stretched name link draws its focus indicator on the whole card.
        'has-[[data-card-link]:focus-visible]:outline-2 has-[[data-card-link]:focus-visible]:outline-offset-2 has-[[data-card-link]:focus-visible]:outline-ring has-[[data-card-link]:focus-visible]:outline-solid',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        {selection ? (
          // Above the stretched name link, with a 40px touch target.
          <label className="relative z-10 -m-2 grid size-10 shrink-0 cursor-pointer place-items-center">
            <SelectCheckbox
              aria-label={`Select ${product.name}`}
              checked={selected}
              disabled={selectionDisabled}
              onCheckedChange={(checked) => {
                selection.onToggle(product.id, checked)
              }}
            />
          </label>
        ) : null}
        <StockBadge stock={product.stock} />
        {selection ? <span className="flex-1" /> : null}
        <StockCount stock={product.stock} className="text-xs text-muted-foreground" />
      </div>
      <h2 id={headingId} className="text-[0.9375rem] leading-5 font-semibold sm:line-clamp-2">
        <Link
          to={`/products/${product.id}`}
          data-card-link
          className="break-words after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
        >
          {product.name}
        </Link>
      </h2>
      {product.description ? (
        <p className="hidden text-[0.8125rem] leading-[1.15rem] text-muted-foreground sm:line-clamp-2">
          {product.description}
        </p>
      ) : (
        <p className="hidden text-[0.8125rem] leading-[1.15rem] text-muted-foreground italic sm:block">
          No description
        </p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 border-t pt-2.5">
        <span className="text-xl font-bold tracking-[-0.01em] tabular-nums">
          {formatPrice(product.price)}
        </span>
        {canEdit ? (
          <Link
            to={`/products/${product.id}/edit`}
            aria-label={`Edit ${product.name}`}
            className="relative z-10 inline-grid size-10 place-items-center rounded-full text-foreground transition-colors hover:bg-primary-soft hover:text-primary"
          >
            <PencilIcon aria-hidden className="size-4" />
          </Link>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        Added <time dateTime={product.createdAtUtc}>{formatDate(product.createdAtUtc)}</time>
      </p>
    </article>
  )
}
