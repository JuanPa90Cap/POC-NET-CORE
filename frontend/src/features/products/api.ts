import { apiRequest } from '@/lib/api'
import type { PagedResult, Product, ProductInput, ProductListParams } from './types'

export function listProducts(
  { page, pageSize }: ProductListParams,
  signal?: AbortSignal,
): Promise<PagedResult<Product>> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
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
