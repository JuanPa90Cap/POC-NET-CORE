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

/** Query string of every `GET /api/products` request, in order. */
function listQueries(api: ReturnType<typeof productsApi>) {
  return api.requestsTo('GET', '/api/products').map((r) => r.url.search)
}

function catalog() {
  return [
    makeProduct({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Desk lamp',
      description: 'Warm light.',
      price: 40,
      stock: 3,
    }),
    makeProduct({
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Keyboard',
      description: 'Backlit LAMP-free keys.',
      price: 120,
      stock: 30,
    }),
    makeProduct({
      id: '00000000-0000-4000-8000-000000000003',
      name: 'Mouse',
      description: null,
      price: 25,
      stock: 0,
    }),
  ]
}

function cardNames() {
  return within(screen.getByRole('list', { name: 'Products' }))
    .getAllByRole('article')
    .map(
      (card) =>
        card.getAttribute('aria-label') ?? within(card).getAllByRole('link')[0]?.textContent,
    )
}

function headerCount() {
  return screen
    .getByRole('heading', { level: 1, name: 'Products' })
    .parentElement?.querySelector('p')?.textContent
}

describe('ProductsPage search and sort', () => {
  it('debounces typing into the URL, resets to page 1 and requests ?search=', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=2&pageSize=10')

    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    expect(search).toHaveAttribute('maxLength', '100')
    await user.type(search, 'lamp')
    // Not applied on every keystroke.
    expect(currentPath(router)).toBe('/products?page=2&pageSize=10')

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&search=lamp')
    })
    await waitFor(() => {
      expect(cardNames()).toEqual(['Desk lamp', 'Keyboard'])
    })
    expect(headerCount()).toBe('2 products found')
    expect(listQueries(api)).toEqual(['?page=2&pageSize=10', '?page=1&pageSize=10&search=lamp'])
  })

  it('applies the search immediately on Enter and trims it', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products')

    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    await user.type(search, '  mouse {Enter}')

    await waitFor(
      () => {
        expect(currentPath(router)).toBe('/products?page=1&pageSize=10&search=mouse')
      },
      { timeout: 200 },
    )
    await waitFor(() => {
      expect(cardNames()).toEqual(['Mouse'])
    })
    expect(headerCount()).toBe('1 product found')
  })

  it('removes the search from the URL and the request when cleared', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=1&pageSize=10&search=lamp&sort=-price')

    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    expect(search).toHaveValue('lamp')
    await waitFor(() => {
      expect(cardNames()).toEqual(['Keyboard', 'Desk lamp'])
    })

    await user.click(screen.getByRole('button', { name: 'Clear search term' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&sort=-price')
    })
    expect(search).toHaveValue('')
    expect(search).toHaveFocus()
    await waitFor(() => {
      expect(cardNames()).toEqual(['Keyboard', 'Desk lamp', 'Mouse'])
    })
    expect(headerCount()).toBe('3 products in the catalog')
    expect(listQueries(api)).toEqual([
      '?page=1&pageSize=10&search=lamp&sort=-price',
      '?page=1&pageSize=10&sort=-price',
    ])
  })

  it('removes the search after the debounce when the text is deleted', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?search=lamp')

    const search = await screen.findByRole('searchbox', { name: 'Search products' })
    await user.clear(search)

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10')
    })
    await waitFor(() => {
      expect(listQueries(api)).toEqual(['?page=1&pageSize=10&search=lamp', '?page=1&pageSize=10'])
    })
  })

  it('sorts through the URL, resets to page 1 and renders the requested order', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?page=1&pageSize=2')

    await screen.findByRole('list', { name: 'Products' })
    const sort = screen.getByRole('combobox', { name: 'Sort by' })
    expect(sort).toHaveValue('createdAt')
    expect(
      within(sort)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Newest first',
      'Oldest first',
      'Name A–Z',
      'Name Z–A',
      'Price: low to high',
      'Price: high to low',
      'Stock: low to high',
      'Stock: high to low',
    ])

    await user.click(screen.getByRole('link', { name: 'Next page' }))
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=2&pageSize=2')
    })

    await user.selectOptions(sort, 'Price: high to low')
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=2&sort=-price')
    })
    await waitFor(() => {
      expect(cardNames()).toEqual(['Keyboard', 'Desk lamp'])
    })

    await user.selectOptions(sort, 'Name Z–A')
    await waitFor(() => {
      expect(cardNames()).toEqual(['Mouse', 'Keyboard'])
    })

    await user.selectOptions(sort, 'Stock: low to high')
    await waitFor(() => {
      expect(cardNames()).toEqual(['Mouse', 'Desk lamp'])
    })

    await user.selectOptions(sort, 'Oldest first')
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=2')
    })
    // Back to the default: no `sort` is sent (the cached first page is refetched).
    await waitFor(() => {
      expect(listQueries(api)).toEqual([
        '?page=1&pageSize=2',
        '?page=2&pageSize=2',
        '?page=1&pageSize=2&sort=-price',
        '?page=1&pageSize=2&sort=-name',
        '?page=1&pageSize=2&sort=stock',
        '?page=1&pageSize=2',
      ])
    })
  })

  it('keeps search and sort in the pagination links', async () => {
    const api = productsApi(makeProducts(25))
    server.use(...api.handlers)
    renderRoute('/products?search=product&sort=-price')

    await screen.findByRole('list', { name: 'Products' })
    expect(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute(
      'href',
      '/products?page=2&pageSize=10&search=product&sort=-price',
    )
  })

  it('falls back to the default sort for an invalid sort in the URL', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?sort=bogus')

    expect(await screen.findByRole('combobox', { name: 'Sort by' })).toHaveValue('createdAt')
    await screen.findByRole('list', { name: 'Products' })
    expect(listQueries(api)).toEqual(['?page=1&pageSize=10'])

    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'desk{Enter}')
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&search=desk')
    })
  })

  it('shows a no-results state with a Clear search action', async () => {
    signedIn()
    const api = productsApi(catalog())
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products?search=zzz&sort=name')

    expect(
      await screen.findByRole('heading', { name: 'No products match “zzz”' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'No products yet' })).not.toBeInTheDocument()
    expect(headerCount()).toBe('0 products found')

    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&sort=name')
    })
    await waitFor(() => {
      expect(cardNames()).toEqual(['Desk lamp', 'Keyboard', 'Mouse'])
    })
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('')
  })

  it('shows the API detail when the search is rejected', async () => {
    const api = productsApi(catalog())
    server.use(...api.handlers)
    renderRoute(`/products?search=${'a'.repeat(101)}`)

    expect(
      await screen.findByRole('heading', { name: "Couldn't load products" }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Search cannot exceed 100 characters.')
  })
})
