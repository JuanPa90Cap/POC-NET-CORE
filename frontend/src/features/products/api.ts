import { apiRequest } from '@/lib/api'
import { DEFAULT_SORT } from './list-params'
import type {
  BulkDeleteProductsRequest,
  BulkDeleteProductsResult,
  PagedResult,
  Product,
  ProductInput,
  ProductListParams,
} from './types'

/** `search` and `sort` are sent only when set, so the default request is unchanged. */
export function listProducts(
  { page, pageSize, search, sort }: ProductListParams,
  signal?: AbortSignal,
): Promise<PagedResult<Product>> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (search) query.set('search', search)
  if (sort !== DEFAULT_SORT) query.set('sort', sort)
  return apiRequest<PagedResult<Product>>(`/api/products?${query.toString()}`, { signal })
}

export function getProduct(id: string, signal?: AbortSignal): Promise<Product> {
  return apiRequest<Product>(`/api/products/${encodeURIComponent(id)}`, { signal })
}

export function createProduct(input: ProductInput): Promise<Product> {
  return apiRequest<Product>('/api/products', { method: 'POST', body: input })
}

export function updateProduct(id: string, input: ProductInput): Promise<Product> {
  return apiRequest<Product>(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: input,
  })
}

export function deleteProduct(id: string): Promise<void> {
  return apiRequest<undefined>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Deletes the caller's products among `ids`; unknown or foreign ids are ignored by the API. */
export function bulkDeleteProducts(ids: string[]): Promise<BulkDeleteProductsResult> {
  const body: BulkDeleteProductsRequest = { ids }
  return apiRequest<BulkDeleteProductsResult>('/api/products/bulk-delete', {
    method: 'POST',
    body,
  })
}
