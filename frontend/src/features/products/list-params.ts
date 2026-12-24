import type { ProductListParams, ProductSort } from './types'

export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const
export const MAX_SEARCH_LENGTH = 100
export const DEFAULT_SORT: ProductSort = 'createdAt'

/** Sort options in display order. */
export const SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: '-name', label: 'Name Z–A' },
  { value: 'price', label: 'Price: low to high' },
  { value: '-price', label: 'Price: high to low' },
  { value: 'stock', label: 'Stock: low to high' },
  { value: '-stock', label: 'Stock: high to low' },
]

export function isProductSort(value: string | null): value is ProductSort {
  return SORT_OPTIONS.some((option) => option.value === value)
}

function positiveInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return parsed >= 1 ? parsed : null
}

/**
 * Reads `page`, `pageSize`, `search` and `sort` from the URL. Invalid or out-of-range values fall
 * back to defaults; `search` is trimmed (its length is validated by the API).
 */
export function parseListParams(searchParams: URLSearchParams): ProductListParams {
  const page = positiveInt(searchParams.get('page')) ?? 1
  const size = positiveInt(searchParams.get('pageSize'))
  const pageSize = size !== null && size <= MAX_PAGE_SIZE ? size : DEFAULT_PAGE_SIZE
  const search = (searchParams.get('search') ?? '').trim()
  const sortParam = searchParams.get('sort')
  const sort = isProductSort(sortParam) ? sortParam : DEFAULT_SORT
  return { page, pageSize, search, sort }
}

/** URL search string; an empty `search` and the default `sort` are omitted. */
export function toListSearch({
  page,
  pageSize,
  search = '',
  sort = DEFAULT_SORT,
}: Pick<ProductListParams, 'page' | 'pageSize'> & Partial<ProductListParams>): string {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  const term = search.trim()
  if (term) query.set('search', term)
  if (sort !== DEFAULT_SORT) query.set('sort', sort)
  return `?${query.toString()}`
}

/** Page numbers to show: all when few, otherwise first, last and the current neighbourhood. */
export function pageWindow(page: number, totalPages: number): (number | 'gap')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)
  const current = Math.min(Math.max(page, 1), totalPages)
  const start = Math.max(2, Math.min(current - 1, totalPages - 4))
  const end = Math.min(totalPages - 1, Math.max(current + 1, 5))
  const items: (number | 'gap')[] = [1]
  if (start > 2) items.push('gap')
  for (let n = start; n <= end; n += 1) items.push(n)
  if (end < totalPages - 1) items.push('gap')
  items.push(totalPages)
  return items
}
