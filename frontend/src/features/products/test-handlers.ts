import { http, HttpResponse } from 'msw'
import { PROBLEM_HEADERS, problem } from '@/test/fixtures'
import { apiUrl } from '@/test/server'
import type { PagedResult, Product } from './types'

/** Noon UTC keeps the rendered calendar date stable across test-runner time zones. */
export const CREATED_AT = '2025-01-15T12:00:00Z'

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: '0b6f4c3e-7a2d-4f19-9c8e-1d2a3b4c5d6e',
    name: 'Mechanical keyboard',
    description: 'Hot-swappable switches.',
    price: 129.5,
    stock: 12,
    createdAtUtc: CREATED_AT,
    updatedAtUtc: null,
    ...overrides,
  }
}

/** `count` products with predictable ids (`…0001`, `…0002`) and names (`Product 1`, …). */
export function makeProducts(count: number): Product[] {
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1
    return makeProduct({
      id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      name: `Product ${n}`,
      price: n * 10,
      stock: n,
    })
  })
}

const SORT_FIELDS = ['name', 'price', 'stock', 'createdAt'] as const

function sortValue(product: Product, field: string): string | number {
  if (field === 'name') return product.name
  if (field === 'price') return product.price
  if (field === 'stock') return product.stock
  return product.createdAtUtc
}

/** Comparator for a valid S9 `sort` token; ties are broken by id. */
function compareBy(sort: string): (a: Product, b: Product) => number {
  const descending = sort.startsWith('-')
  const field = descending ? sort.slice(1) : sort
  return (a, b) => {
    const x = sortValue(a, field)
    const y = sortValue(b, field)
    const order = x < y ? -1 : x > y ? 1 : 0
    if (order !== 0) return descending ? -order : order
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  }
}

export interface RecordedRequest {
  method: string
  url: URL
  authorization: string | null
  body: unknown
}

/**
 * In-memory products API backed by `products` (mutated by write requests). Every request is
 * appended to `requests` so tests can assert what the UI actually sent.
 */
export function productsApi(initial: Product[] = []) {
  const products = [...initial]
  const requests: RecordedRequest[] = []

  async function record(request: Request): Promise<RecordedRequest> {
    const text = request.method === 'GET' || request.method === 'DELETE' ? '' : await request.text()
    const entry: RecordedRequest = {
      method: request.method,
      url: new URL(request.url),
      authorization: request.headers.get('Authorization'),
      body: text ? (JSON.parse(text) as unknown) : null,
    }
    requests.push(entry)
    return entry
  }

  const notFound = (id: string) =>
    HttpResponse.json(problem(404, 'Not Found', `Product '${id}' was not found.`), {
      status: 404,
      headers: PROBLEM_HEADERS,
    })

  const unauthorized = () => new HttpResponse(null, { status: 401 })

  const badRequest = (detail: string) =>
    HttpResponse.json(problem(400, 'Bad Request', detail), {
      status: 400,
      headers: PROBLEM_HEADERS,
    })

  const handlers = [
    // S9: optional `search` (name or description, case-insensitive) and `sort`; paging applies
    // after both. Without `sort` the in-memory insertion order is kept (stands in for createdAt).
    http.get(apiUrl('/api/products'), async ({ request }) => {
      const { url, authorization } = await record(request)
      if (!authorization) return unauthorized()
      const page = Number(url.searchParams.get('page') ?? '1')
      const pageSize = Number(url.searchParams.get('pageSize') ?? '20')
      const search = (url.searchParams.get('search') ?? '').trim()
      const sort = url.searchParams.get('sort')
      if (search.length > 100) return badRequest('Search cannot exceed 100 characters.')
      if (sort !== null && !SORT_FIELDS.some((field) => sort === field || sort === `-${field}`)) {
        return badRequest(
          'Sort must be one of: name, -name, price, -price, stock, -stock, createdAt, -createdAt.',
        )
      }
      const term = search.toLowerCase()
      const matches = products.filter(
        (p) =>
          !term ||
          p.name.toLowerCase().includes(term) ||
          (p.description ?? '').toLowerCase().includes(term),
      )
      const sorted = sort === null ? matches : [...matches].sort(compareBy(sort))
      const body: PagedResult<Product> = {
        items: sorted.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        totalCount: sorted.length,
      }
      return HttpResponse.json(body)
    }),
    http.get(apiUrl('/api/products/:id'), async ({ request, params }) => {
      const { authorization } = await record(request)
      if (!authorization) return unauthorized()
      const product = products.find((p) => p.id === params.id)
      return product ? HttpResponse.json(product) : notFound(String(params.id))
    }),
    http.post(apiUrl('/api/products'), async ({ request }) => {
      const { body, authorization } = await record(request)
      if (!authorization) return unauthorized()
      const created = makeProduct({
        ...(body as Partial<Product>),
        id: 'c0ffee00-0000-4000-8000-000000000001',
      })
      products.unshift(created)
      return HttpResponse.json(created, {
        status: 201,
        headers: { Location: apiUrl(`/api/products/${created.id}`) },
      })
    }),
    // S3/S4: `products` are the caller's own; unknown (or another user's) ids are ignored and
    // duplicates count once. 1–100 ids, otherwise 400 and nothing is deleted.
    http.post(apiUrl('/api/products/bulk-delete'), async ({ request }) => {
      const { body, authorization } = await record(request)
      if (!authorization) return unauthorized()
      const ids = (body as { ids?: unknown } | null)?.ids
      if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100) {
        return badRequest('Provide between 1 and 100 product ids.')
      }
      let deletedCount = 0
      for (const id of new Set(ids)) {
        const index = products.findIndex((p) => p.id === id)
        if (index === -1) continue
        products.splice(index, 1)
        deletedCount += 1
      }
      return HttpResponse.json({ deletedCount })
    }),
    http.put(apiUrl('/api/products/:id'), async ({ request, params }) => {
      const { body, authorization } = await record(request)
      if (!authorization) return unauthorized()
      const index = products.findIndex((p) => p.id === params.id)
      const current = products[index]
      if (!current) return notFound(String(params.id))
      const updated: Product = {
        ...current,
        ...(body as Partial<Product>),
        updatedAtUtc: '2025-02-01T12:00:00Z',
      }
      products[index] = updated
      return HttpResponse.json(updated)
    }),
    http.delete(apiUrl('/api/products/:id'), async ({ request, params }) => {
      const { authorization } = await record(request)
      if (!authorization) return unauthorized()
      const index = products.findIndex((p) => p.id === params.id)
      if (index === -1) return notFound(String(params.id))
      products.splice(index, 1)
      return new HttpResponse(null, { status: 204 })
    }),
  ]

  return {
    handlers,
    products,
    requests,
    /** Requests matching a method and exact pathname. */
    requestsTo: (method: string, pathname: string) =>
      requests.filter((r) => r.method === method && r.url.pathname === pathname),
  }
}
