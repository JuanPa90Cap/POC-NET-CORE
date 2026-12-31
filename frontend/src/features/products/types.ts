/** Product as returned by `GET /api/products/{id}` and the write endpoints. */
export interface Product {
  id: string
  name: string
  description: string | null
  price: number
  stock: number
  createdAtUtc: string
  updatedAtUtc: string | null
}

/** Body of `POST /api/products` and `PUT /api/products/{id}`. */
export interface ProductInput {
  name: string
  description: string | null
  price: number
  stock: number
}

/** Body of `POST /api/products/bulk-delete` (1–100 ids). */
export interface BulkDeleteProductsRequest {
  ids: string[]
}

/** Response of `POST /api/products/bulk-delete`: only the caller's products are deleted. */
export interface BulkDeleteProductsResult {
  deletedCount: number
}

/** Page of results returned by `GET /api/products`. */
export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

/** `sort` values accepted by `GET /api/products` (`-` = descending). */
export type ProductSort =
  'name' | '-name' | 'price' | '-price' | 'stock' | '-stock' | 'createdAt' | '-createdAt'

export interface ProductListParams {
  page: number
  pageSize: number
  /** Trimmed search term; `''` = no filter. */
  search: string
  sort: ProductSort
}
