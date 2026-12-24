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
