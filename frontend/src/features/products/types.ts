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

/** Page of results returned by `GET /api/products`. */
export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

export interface ProductListParams {
  page: number
  pageSize: number
}
