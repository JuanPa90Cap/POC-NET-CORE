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

  const handlers = [
    http.get(apiUrl('/api/products'), async ({ request }) => {
      const { url } = await record(request)
      const page = Number(url.searchParams.get('page') ?? '1')
      const pageSize = Number(url.searchParams.get('pageSize') ?? '20')
      const body: PagedResult<Product> = {
        items: products.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        totalCount: products.length,
      }
      return HttpResponse.json(body)
    }),
    http.get(apiUrl('/api/products/:id'), async ({ request, params }) => {
      await record(request)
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
