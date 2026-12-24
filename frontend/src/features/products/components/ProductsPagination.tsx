import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { DEFAULT_SORT, PAGE_SIZE_OPTIONS, pageWindow, toListSearch } from '../list-params'
import type { ProductSort } from '../types'

interface ProductsPaginationProps {
  page: number
  pageSize: number
  /** Kept in the page links. */
  search?: string
  sort?: ProductSort
  totalCount: number
  onPageSizeChange: (pageSize: number) => void
}

const pill =
  'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3 text-sm font-medium tabular-nums transition-colors'

export function ProductsPagination({
  page,
  pageSize,
  search = '',
  sort = DEFAULT_SORT,
  totalCount,
  onPageSizeChange,
}: ProductsPaginationProps) {
  const filters = { search, sort }
  const selectId = useId()
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const from = totalCount === 0 ? 0 : Math.min((page - 1) * pageSize + 1, totalCount)
  const to = Math.min(page * pageSize, totalCount)
  const noun = totalCount === 1 ? 'product' : 'products'
  const sizes: readonly number[] = PAGE_SIZE_OPTIONS.includes(
    pageSize as (typeof PAGE_SIZE_OPTIONS)[number],
  )
    ? PAGE_SIZE_OPTIONS
    : [...PAGE_SIZE_OPTIONS, pageSize].sort((a, b) => a - b)

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-col gap-4 text-sm text-muted-foreground lg:flex-row lg:items-center lg:justify-between"
    >
      <p aria-live="polite">{`Showing ${from}–${to} of ${totalCount.toLocaleString('en-US')} ${noun}`}</p>
      <div className="flex items-center justify-between gap-1 md:justify-start">
        <PageLink
          label="Previous page"
          target={page > 1 ? Math.min(page - 1, totalPages) : null}
          pageSize={pageSize}
          filters={filters}
        >
          <ChevronLeftIcon aria-hidden className="size-4" />
          <span className="hidden md:inline">Previous</span>
        </PageLink>
        <p className="text-foreground tabular-nums md:sr-only">{`Page ${page} of ${totalPages}`}</p>
        <ol className="hidden items-center gap-1 md:flex">
          {pageWindow(page, totalPages).map((item, index) =>
            item === 'gap' ? (
              <li key={`gap-${index}`} aria-hidden className={cn(pill, 'px-1')}>
                …
              </li>
            ) : (
              <li key={item}>
                {item === page ? (
                  <span
                    aria-current="page"
                    className={cn(pill, 'bg-primary text-primary-foreground')}
                  >
                    <span className="sr-only">Page </span>
                    {item}
                  </span>
                ) : (
                  <Link
                    to={{ search: toListSearch({ page: item, pageSize, ...filters }) }}
                    aria-label={`Page ${item}`}
                    className={cn(pill, 'text-foreground hover:bg-background')}
                  >
                    {item}
                  </Link>
                )}
              </li>
            ),
          )}
        </ol>
        <PageLink
          label="Next page"
          target={page < totalPages ? page + 1 : null}
          pageSize={pageSize}
          filters={filters}
        >
          <span className="hidden md:inline">Next</span>
          <ChevronRightIcon aria-hidden className="size-4" />
        </PageLink>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor={selectId}>Rows per page</label>
        <select
          id={selectId}
          value={pageSize}
          onChange={(event) => {
            onPageSizeChange(Number(event.target.value))
          }}
          className="h-10 rounded-full border border-input bg-background px-3 text-sm text-foreground"
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>
    </nav>
  )
}

function PageLink({
  label,
  target,
  pageSize,
  filters,
  children,
}: {
  label: string
  target: number | null
  pageSize: number
  filters: { search: string; sort: ProductSort }
  children: ReactNode
}) {
  // Mobile: 44px outlined icon buttons; desktop: text pills as in the design.
  const className = cn(
    pill,
    'size-11 border border-border bg-background px-0 text-foreground md:size-auto md:h-10 md:border-transparent md:bg-transparent md:px-3',
  )
  if (target === null) {
    return (
      <button type="button" aria-label={label} disabled className={cn(className, 'opacity-50')}>
        {children}
      </button>
    )
  }
  return (
    <Link
      to={{ search: toListSearch({ page: target, pageSize, ...filters }) }}
      aria-label={label}
      className={cn(className, 'hover:bg-muted md:hover:bg-background')}
    >
      {children}
    </Link>
  )
}
