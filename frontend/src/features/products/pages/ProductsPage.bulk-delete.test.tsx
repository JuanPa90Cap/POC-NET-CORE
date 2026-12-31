import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession, PROBLEM_HEADERS, problem } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { meHandler } from '@/features/auth/test-handlers'
import { makeProducts, productsApi } from '../test-handlers'

beforeEach(() => {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
})

const SELECT_PAGE = 'Select all products on this page'

function list() {
  return screen.getByRole('list', { name: 'Products' })
}

function rowCheckbox(name: string) {
  return within(list()).getByRole('checkbox', { name: `Select ${name}` })
}

function rowCheckboxes() {
  return within(list()).getAllByRole('checkbox')
}

function cardNames() {
  return within(list())
    .getAllByRole('article')
    .map((card) => within(card).getAllByRole('link')[0]?.textContent)
}

function deleteButton() {
  return screen.queryByRole('button', { name: /^Delete selected/ })
}

const id = (n: number) => makeProducts(n)[n - 1]?.id

describe('ProductsPage bulk delete', () => {
  it('selects rows with their checkbox and shows the selected count on the delete button', async () => {
    server.use(...productsApi(makeProducts(3)).handlers)
    const { user } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    expect(rowCheckboxes()).toHaveLength(3)
    expect(deleteButton()).not.toBeInTheDocument()

    await user.click(rowCheckbox('Product 1'))
    expect(rowCheckbox('Product 1')).toBeChecked()
    expect(deleteButton()).toHaveAccessibleName('Delete selected (1)')

    await user.click(rowCheckbox('Product 3'))
    expect(deleteButton()).toHaveAccessibleName('Delete selected (2)')
    expect(screen.getByRole('checkbox', { name: SELECT_PAGE })).toBePartiallyChecked()

    await user.click(rowCheckbox('Product 1'))
    expect(rowCheckbox('Product 1')).not.toBeChecked()
    expect(deleteButton()).toHaveAccessibleName('Delete selected (1)')

    await user.click(rowCheckbox('Product 3'))
    expect(deleteButton()).not.toBeInTheDocument()
  })

  it('selects every product on the current page with the header checkbox and clears them', async () => {
    server.use(...productsApi(makeProducts(25)).handlers)
    const { user } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    const header = screen.getByRole('checkbox', { name: SELECT_PAGE })
    expect(header).not.toBeChecked()

    await user.click(header)
    expect(header).toBeChecked()
    expect(header).not.toBePartiallyChecked()
    expect(rowCheckboxes()).toHaveLength(10)
    for (const box of rowCheckboxes()) expect(box).toBeChecked()
    expect(deleteButton()).toHaveAccessibleName('Delete selected (10)')

    await user.click(header)
    expect(header).not.toBeChecked()
    for (const box of rowCheckboxes()) expect(box).not.toBeChecked()
    expect(deleteButton()).not.toBeInTheDocument()
  })

  it('clears the selection when the page, search or sort changes', async () => {
    server.use(...productsApi(makeProducts(25)).handlers)
    const { user, router } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    await user.click(rowCheckbox('Product 1'))
    expect(deleteButton()).toBeInTheDocument()

    // Page change.
    await user.click(screen.getByRole('link', { name: 'Next page' }))
    expect(await within(list()).findByRole('link', { name: 'Product 11' })).toBeInTheDocument()
    expect(deleteButton()).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: SELECT_PAGE })).not.toBeChecked()

    // Sort change.
    await waitFor(() => {
      expect(rowCheckbox('Product 11')).toBeEnabled()
    })
    await user.click(rowCheckbox('Product 11'))
    expect(deleteButton()).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Name A–Z')
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&sort=name')
    })
    expect(deleteButton()).not.toBeInTheDocument()

    // Search change.
    await waitFor(() => {
      expect(rowCheckbox('Product 1')).toBeEnabled()
    })
    await user.click(rowCheckbox('Product 1'))
    expect(deleteButton()).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'Product 2{Enter}')
    await waitFor(() => {
      expect(currentPath(router)).toBe('/products?page=1&pageSize=10&search=Product+2&sort=name')
    })
    expect(deleteButton()).not.toBeInTheDocument()
  })

  it('deletes the selected products on confirm, toasts the count, clears the selection and refreshes', async () => {
    const api = productsApi(makeProducts(3))
    server.use(...api.handlers)
    const { user } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    await user.click(rowCheckbox('Product 1'))
    await user.click(rowCheckbox('Product 2'))
    await user.click(screen.getByRole('button', { name: /^Delete selected/ }))

    const dialog = await screen.findByRole('alertdialog', { name: 'Delete 2 products?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete products' }))

    expect(await screen.findByText('Deleted 2 products.')).toBeInTheDocument()
    await waitFor(() => {
      expect(cardNames()).toEqual(['Product 3'])
    })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(deleteButton()).not.toBeInTheDocument()
    expect(rowCheckbox('Product 3')).not.toBeChecked()
    expect(screen.getByText('Showing 1–1 of 1 product')).toBeInTheDocument()

    const posts = api.requestsTo('POST', '/api/products/bulk-delete')
    expect(posts).toHaveLength(1)
    expect(posts[0]?.authorization).toBe('Bearer test-token')
    expect(posts[0]?.body).toEqual({ ids: [id(1), id(2)] })
    expect(api.products.map((p) => p.name)).toEqual(['Product 3'])
  })

  it('deletes nothing when the confirmation is cancelled', async () => {
    const api = productsApi(makeProducts(3))
    server.use(...api.handlers)
    const { user } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    await user.click(rowCheckbox('Product 2'))
    await user.click(screen.getByRole('button', { name: /^Delete selected/ }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete 1 product?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(api.requestsTo('POST', '/api/products/bulk-delete')).toHaveLength(0)
    expect(api.products).toHaveLength(3)
    expect(cardNames()).toEqual(['Product 1', 'Product 2', 'Product 3'])
    expect(rowCheckbox('Product 2')).toBeChecked()
    expect(deleteButton()).toHaveAccessibleName('Delete selected (1)')
  })

  it('shows the API error and keeps the selection when the delete fails', async () => {
    const api = productsApi(makeProducts(3))
    server.use(...api.handlers)
    // Registered later, so it takes precedence over the in-memory handler.
    server.use(
      http.post(apiUrl('/api/products/bulk-delete'), () =>
        HttpResponse.json(problem(500, 'Server error', 'The database is unavailable.'), {
          status: 500,
          headers: PROBLEM_HEADERS,
        }),
      ),
    )
    const { user } = renderRoute('/products')

    await screen.findByRole('list', { name: 'Products' })
    await user.click(rowCheckbox('Product 1'))
    await user.click(rowCheckbox('Product 3'))
    await user.click(screen.getByRole('button', { name: /^Delete selected/ }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete 2 products?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete products' }))

    expect(await screen.findByText('The database is unavailable.')).toBeInTheDocument()
    expect(api.products).toHaveLength(3)
    // Like the single delete, the dialog stays open so the user can retry or cancel.
    await waitFor(() => {
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled()
    })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(cardNames()).toEqual(['Product 1', 'Product 2', 'Product 3'])
    expect(deleteButton()).toHaveAccessibleName('Delete selected (2)')
    expect(rowCheckbox('Product 1')).toBeChecked()
    expect(rowCheckbox('Product 3')).toBeChecked()
  })
})
