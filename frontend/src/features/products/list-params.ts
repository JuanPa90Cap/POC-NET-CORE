import type { ProductListParams } from './types'

export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const

function positiveInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null
  const parsed = Number(value)
  return parsed >= 1 ? parsed : null
}

/** Reads `page`/`pageSize` from the URL; invalid or out-of-range values fall back to defaults. */
export function parseListParams(searchParams: URLSearchParams): ProductListParams {
  const page = positiveInt(searchParams.get('page')) ?? 1
  const size = positiveInt(searchParams.get('pageSize'))
  const pageSize = size !== null && size <= MAX_PAGE_SIZE ? size : DEFAULT_PAGE_SIZE
  return { page, pageSize }
}

export function toListSearch({ page, pageSize }: ProductListParams): string {
  return `?page=${page}&pageSize=${pageSize}`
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
