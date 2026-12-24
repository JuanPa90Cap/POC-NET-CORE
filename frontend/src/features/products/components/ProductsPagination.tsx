import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PAGE_SIZE_OPTIONS, toListSearch } from '../list-params'

interface ProductsPaginationProps {
  page: number
  pageSize: number
  totalCount: number
  onPageSizeChange: (pageSize: number) => void
}

export function ProductsPagination({
  page,
  pageSize,
  totalCount,
  onPageSizeChange,
}: ProductsPaginationProps) {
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
      className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <p aria-live="polite">{`Showing ${from}–${to} of ${totalCount.toLocaleString('en-US')} ${noun}`}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <label htmlFor={selectId}>Rows per page</label>
          <select
            id={selectId}
            value={pageSize}
            onChange={(event) => {
              onPageSizeChange(Number(event.target.value))
            }}
            className="h-8 rounded-lg border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {sizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
        <p className="tabular-nums">{`Page ${page} of ${totalPages}`}</p>
        <div className="flex items-center gap-1">
          <PageLink
            label="Previous page"
            target={page > 1 ? Math.min(page - 1, totalPages) : null}
            pageSize={pageSize}
          >
            <ChevronLeftIcon aria-hidden />
          </PageLink>
          <PageLink
            label="Next page"
            target={page < totalPages ? page + 1 : null}
            pageSize={pageSize}
          >
            <ChevronRightIcon aria-hidden />
          </PageLink>
        </div>
      </div>
    </nav>
  )
}

function PageLink({
  label,
  target,
  pageSize,
  children,
}: {
  label: string
  target: number | null
  pageSize: number
  children: ReactNode
}) {
  if (target === null) {
    return (
      <Button variant="outline" size="icon" aria-label={label} disabled>
        {children}
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" size="icon">
      <Link to={{ search: toListSearch({ page: target, pageSize }) }} aria-label={label}>
        {children}
      </Link>
    </Button>
  )
}
