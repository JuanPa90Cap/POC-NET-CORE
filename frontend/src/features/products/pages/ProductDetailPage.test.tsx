import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { server } from '@/test/server'
import { meHandler } from '@/features/auth/test-handlers'
import { makeProduct, makeProducts, productsApi } from '../test-handlers'

const product = makeProduct({
  name: 'Desk lamp',
  description: 'Warm light.',
  price: 49.99,
  stock: 7,
})
const detailPath = `/products/${product.id}`
const apiPath = `/api/products/${product.id}`

function signedIn() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
}

describe('ProductDetailPage', () => {
  it('shows the product read-only to anonymous users', async () => {
    server.use(...productsApi([product]).handlers)
    renderRoute(detailPath)

    expect(await screen.findByRole('heading', { name: 'Desk lamp' })).toBeInTheDocument()
    expect(screen.getByText('Warm light.')).toBeInTheDocument()
    expect(screen.getByText('$49.99')).toBeInTheDocument()
    expect(screen.getByText('7 in stock')).toBeInTheDocument()
    expect(screen.getByText('Jan 15, 2025')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it.each([
    { stock: 0, status: 'Out of stock' },
    { stock: 1, status: 'Low stock' },
    { stock: 10, status: 'Low stock' },
    { stock: 11, status: 'In stock' },
  ])('shows "$status" for a stock of $stock', async ({ stock, status }) => {
    server.use(...productsApi([{ ...product, stock }]).handlers)
    renderRoute(detailPath)

    expect(await screen.findByRole('heading', { name: 'Desk lamp' })).toBeInTheDocument()
    expect(screen.getByText(status)).toBeInTheDocument()
    for (const other of ['Out of stock', 'Low stock', 'In stock'].filter((s) => s !== status)) {
      expect(screen.queryByText(other)).not.toBeInTheDocument()
    }
  })

  it('shows a not-found state when the API returns 404', async () => {
    server.use(...productsApi([]).handlers)
    renderRoute(detailPath)

    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to products' })).toHaveAttribute(
      'href',
      '/products',
    )
  })

  it('shows edit and delete actions when authenticated', async () => {
    signedIn()
    server.use(...productsApi([product]).handlers)
    renderRoute(detailPath)

    expect(await screen.findByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      `${detailPath}/edit`,
    )
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('asks for confirmation, deletes and returns to the list', async () => {
    signedIn()
    const others = makeProducts(2)
    const api = productsApi([product, ...others])
    server.use(...api.handlers)
    const { user, router } = renderRoute(detailPath)

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete product?' })
    expect(within(dialog).getByText(/"Desk lamp" will be permanently deleted/)).toBeInTheDocument()
    expect(api.requestsTo('DELETE', apiPath)).toHaveLength(0)

    await user.click(within(dialog).getByRole('button', { name: 'Delete product' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products')
    })
    expect(await screen.findByText('Product deleted.')).toBeInTheDocument()
    const deletes = api.requestsTo('DELETE', apiPath)
    expect(deletes).toHaveLength(1)
    expect(deletes[0]?.authorization).toBe('Bearer test-token')
    const list = await screen.findByRole('list', { name: 'Products' })
    expect(within(list).getByRole('link', { name: 'Product 1' })).toBeInTheDocument()
    expect(within(list).queryByRole('link', { name: 'Desk lamp' })).not.toBeInTheDocument()
  })

  it('does nothing when the deletion is cancelled', async () => {
    signedIn()
    const api = productsApi([product])
    server.use(...api.handlers)
    const { user, router } = renderRoute(detailPath)

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete product?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(api.requestsTo('DELETE', apiPath)).toHaveLength(0)
    expect(currentPath(router)).toBe(detailPath)
  })

  it('returns to the list when the product was already deleted (404)', async () => {
    signedIn()
    const api = productsApi([product])
    server.use(...api.handlers)
    const { user, router } = renderRoute(detailPath)

    await user.click(await screen.findByRole('button', { name: 'Delete' }))
    // Someone else deletes it while the dialog is open.
    api.products.splice(0, api.products.length)
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete product?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete product' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products')
    })
    expect(await screen.findByText('This product no longer exists.')).toBeInTheDocument()
    expect(api.requestsTo('DELETE', apiPath)).toHaveLength(1)
  })
})
