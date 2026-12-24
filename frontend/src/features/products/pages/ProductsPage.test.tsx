import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession, PROBLEM_HEADERS, problem } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { meHandler } from '@/features/auth/test-handlers'
import { makeProduct, makeProducts, productsApi } from '../test-handlers'

function signedIn() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
}

function listParams(api: ReturnType<typeof productsApi>) {
  return api
    .requestsTo('GET', '/api/products')
    .map(
      (r) =>
        `page=${r.url.searchParams.get('page')}&pageSize=${r.url.searchParams.get('pageSize')}`,
    )
}

describe('ProductsPage', () => {
  it('lists products with formatted price, stock, created date and the total count', async () => {
    const api = productsApi([makeProduct({ name: 'Desk lamp', price: 1234.5, stock: 0 })])
    server.use(...api.handlers)
    renderRoute('/products')

    const table = await screen.findByRole('table')
    const row = within(table).getByRole('row', { name: /desk lamp/i })
    expect(within(row).getByRole('link', { name: 'Desk lamp' })).toHaveAttribute(
      'href',
      '/products/0b6f4c3e-7a2d-4f19-9c8e-1d2a3b4c5d6e',
    )
    expect(within(row).getByText('$1,234.50')).toBeInTheDocument()
    expect(within(row).getByText('Out of stock')).toBeInTheDocument()
    expect(within(row).getByText('Jan 15, 2025')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–1 of 1 product')).toBeInTheDocument()
    expect(listParams(api)).toEqual(['page=1&pageSize=10'])
  })

  it('changes page through the URL and requests that page', async () => {
    const api = productsApi(makeProducts(25))
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products')

    const table = await screen.findByRole('table')
    expect(within(table).getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 25 products')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Next page' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=2&pageSize=10')
    })
    expect(
      await within(screen.getByRole('table')).findByRole('link', { name: 'Product 11' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Showing 11–20 of 25 products')).toBeInTheDocument()
    expect(listParams(api)).toEqual(['page=1&pageSize=10', 'page=2&pageSize=10'])
  })

  it('reads page and page size from the URL and resets to page 1 when the size changes', async () => {
    const api = productsApi(makeProducts(25))
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=3&pageSize=5')

    expect(
      await within(await screen.findByRole('table')).findByRole('link', { name: 'Product 11' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Page 3 of 5')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Rows per page'), '20')

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=20')
    })
    expect(await screen.findByText('Showing 1–20 of 25 products')).toBeInTheDocument()
    expect(listParams(api)).toEqual(['page=3&pageSize=5', 'page=1&pageSize=20'])
  })

  it('falls back to defaults for an out-of-range page size', async () => {
    const api = productsApi(makeProducts(3))
    server.use(...api.handlers)
    renderRoute('/products?page=0&pageSize=500')

    await screen.findByRole('table')
    expect(listParams(api)).toEqual(['page=1&pageSize=10'])
  })

  it('shows a read-only empty state to anonymous users', async () => {
    server.use(...productsApi([]).handlers)
    renderRoute('/products')

    expect(await screen.findByRole('heading', { name: 'No products yet' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Create product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New product' })).not.toBeInTheDocument()
  })

  it('offers a create action in the empty state when authenticated', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    renderRoute('/products')

    expect(await screen.findByRole('heading', { name: 'No products yet' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create product' })).toHaveAttribute(
      'href',
      '/products/new',
    )
    expect(screen.getByRole('link', { name: 'New product' })).toHaveAttribute(
      'href',
      '/products/new',
    )
  })

  it('hides write actions from anonymous users when there are products', async () => {
    server.use(...productsApi(makeProducts(2)).handlers)
    renderRoute('/products')

    await screen.findByRole('table')
    expect(screen.queryByRole('link', { name: 'New product' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument()
  })

  it('shows an error state and recovers on retry', async () => {
    let calls = 0
    server.use(
      http.get(apiUrl('/api/products'), () => {
        calls += 1
        if (calls === 1) {
          return HttpResponse.json(problem(500, 'Server error', 'The database is unavailable.'), {
            status: 500,
            headers: PROBLEM_HEADERS,
          })
        }
        return HttpResponse.json({
          items: makeProducts(1),
          page: 1,
          pageSize: 10,
          totalCount: 1,
        })
      }),
    )
    const { user } = renderRoute('/products')

    expect(
      await screen.findByRole('heading', { name: "Couldn't load products" }),
    ).toBeInTheDocument()
    expect(screen.getByText('The database is unavailable.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(
      await within(await screen.findByRole('table')).findByRole('link', { name: 'Product 1' }),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
