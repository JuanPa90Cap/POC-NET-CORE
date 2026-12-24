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

    const list = await screen.findByRole('list', { name: 'Products' })
    const row = within(list).getByRole('article', { name: 'Desk lamp' })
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

    const list = await screen.findByRole('list', { name: 'Products' })
    expect(within(list).getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(screen.getByText('Showing 1–10 of 25 products')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Next page' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=2&pageSize=10')
    })
    expect(
      await within(screen.getByRole('list', { name: 'Products' })).findByRole('link', {
        name: 'Product 11',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Showing 11–20 of 25 products')).toBeInTheDocument()
    expect(listParams(api)).toEqual(['page=1&pageSize=10', 'page=2&pageSize=10'])
  })

  it('reads page and page size from the URL and resets to page 1 when the size changes', async () => {
    const api = productsApi(makeProducts(25))
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=3&pageSize=5')

    expect(
      await within(await screen.findByRole('list', { name: 'Products' })).findByRole('link', {
        name: 'Product 11',
      }),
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

    await screen.findByRole('list', { name: 'Products' })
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
    // Page header action; the mobile tab bar has its own "New product" link outside <main>.
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'New product' }),
    ).toHaveAttribute('href', '/products/new')
  })

  it('hides write actions from anonymous users when there are products', async () => {
    server.use(...productsApi(makeProducts(2)).handlers)
    renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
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
      await within(await screen.findByRole('list', { name: 'Products' })).findByRole('link', {
        name: 'Product 1',
      }),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('shows a stock status on each card: out at 0, low from 1 to 10, in stock above 10', async () => {
    const cases = [
      { stock: 0, status: 'Out of stock' },
      { stock: 1, status: 'Low stock' },
      { stock: 10, status: 'Low stock' },
      { stock: 11, status: 'In stock' },
    ]
    server.use(
      ...productsApi(
        cases.map(({ stock }, index) =>
          makeProduct({
            id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
            name: `Stock ${stock}`,
            stock,
          }),
        ),
      ).handlers,
    )
    renderRoute('/products')

    const list = await screen.findByRole('list', { name: 'Products' })
    for (const { stock, status } of cases) {
      const card = within(list).getByRole('article', { name: `Stock ${stock}` })
      expect(within(card).getByText(status)).toBeInTheDocument()
      for (const other of ['Out of stock', 'Low stock', 'In stock'].filter((s) => s !== status)) {
        expect(within(card).queryByText(other)).not.toBeInTheDocument()
      }
    }
  })

  it('numbers the pages, marks the current one and navigates through the URL', async () => {
    const api = productsApi(makeProducts(25))
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=2&pageSize=10')

    await screen.findByRole('list', { name: 'Products' })
    const pagination = screen.getByRole('navigation', { name: 'Pagination' })
    expect(pagination.querySelector('[aria-current="page"]')).toHaveTextContent('Page 2')
    expect(within(pagination).getByRole('link', { name: 'Page 1' })).not.toHaveAttribute(
      'aria-current',
    )

    await user.click(within(pagination).getByRole('link', { name: 'Page 3' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=3&pageSize=10')
    })
    expect(await screen.findByText('Showing 21–25 of 25 products')).toBeInTheDocument()
    expect(listParams(api)).toEqual(['page=2&pageSize=10', 'page=3&pageSize=10'])
  })

  it('links each card to its edit page when authenticated', async () => {
    signedIn()
    const product = makeProduct({ name: 'Desk lamp' })
    server.use(...productsApi([product]).handlers)
    renderRoute('/products')

    const list = await screen.findByRole('list', { name: 'Products' })
    const card = within(list).getByRole('article', { name: 'Desk lamp' })
    expect(within(card).getByRole('link', { name: 'Edit Desk lamp' })).toHaveAttribute(
      'href',
      `/products/${product.id}/edit`,
    )
  })
})
