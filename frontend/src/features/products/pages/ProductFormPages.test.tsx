import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { meHandler, problemResponse } from '@/features/auth/test-handlers'
import { makeProduct, productsApi } from '../test-handlers'

const CREATED_ID = 'c0ffee00-0000-4000-8000-000000000001'
const existing = makeProduct({
  name: 'Desk lamp',
  description: 'Warm light.',
  price: 49.99,
  stock: 7,
})

function signedIn() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
}

describe('Product write routes', () => {
  it.each(['/products/new', `/products/${existing.id}/edit`])(
    'redirects anonymous users from %s to login',
    async (path) => {
      server.use(...productsApi([existing]).handlers)
      const { router } = renderRoute(path)

      expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
      expect(currentPath(router)).toBe(`/login?redirect=${encodeURIComponent(path)}`)
    },
  )
})

describe('Create product', () => {
  it('validates required fields without calling the API', async () => {
    signedIn()
    const api = productsApi()
    server.use(...api.handlers)
    const { user } = renderRoute('/products/new')

    await user.click(await screen.findByRole('button', { name: 'Create product' }))

    expect(await screen.findByText('Name is required.')).toBeInTheDocument()
    expect(screen.getByText('Price is required.')).toBeInTheDocument()
    expect(screen.getByText('Stock is required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Name')).toHaveFocus()
    expect(api.requestsTo('POST', '/api/products')).toHaveLength(0)
  })

  it('rejects values that break the backend rules', async () => {
    signedIn()
    const api = productsApi()
    server.use(...api.handlers)
    const { user } = renderRoute('/products/new')

    await user.click(await screen.findByLabelText('Name'))
    await user.paste('x'.repeat(201))
    await user.click(screen.getByLabelText('Description'))
    await user.paste('d'.repeat(2001))
    await user.type(screen.getByLabelText('Price'), '-1')
    await user.type(screen.getByLabelText('Stock'), '1.5')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByText('Name must be at most 200 characters.')).toBeInTheDocument()
    expect(screen.getByText('Description must be at most 2000 characters.')).toBeInTheDocument()
    expect(screen.getByText('Price cannot be negative.')).toBeInTheDocument()
    expect(screen.getByText('Stock must be a whole number.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), '   ')
    await user.clear(screen.getByLabelText('Price'))
    await user.type(screen.getByLabelText('Price'), '1.234')
    await user.clear(screen.getByLabelText('Stock'))
    await user.type(screen.getByLabelText('Stock'), '-2')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByText('Name is required.')).toBeInTheDocument()
    expect(screen.getByText('Price can have at most 2 decimal places.')).toBeInTheDocument()
    expect(screen.getByText('Stock cannot be negative.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Price'))
    await user.type(screen.getByLabelText('Price'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByText('Price must be a number.')).toBeInTheDocument()
    expect(api.requestsTo('POST', '/api/products')).toHaveLength(0)
  })

  it('shows the server 400 detail inline and stays on the form', async () => {
    signedIn()
    server.use(
      http.post(apiUrl('/api/products'), () =>
        problemResponse(400, 'Bad Request', 'Product name cannot exceed 200 characters.'),
      ),
    )
    const { user, router } = renderRoute('/products/new')

    await user.type(await screen.findByLabelText('Name'), 'Lamp')
    await user.type(screen.getByLabelText('Price'), '10')
    await user.type(screen.getByLabelText('Stock'), '1')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Product name cannot exceed 200 characters.',
    )
    expect(currentPath(router)).toBe('/products/new')
  })

  it('creates the product, shows a toast and navigates to its detail page', async () => {
    signedIn()
    const api = productsApi()
    server.use(...api.handlers)
    const { user, router } = renderRoute('/products/new')

    await user.type(await screen.findByLabelText('Name'), '  Standing desk  ')
    await user.type(screen.getByLabelText('Price'), '499.9')
    await user.type(screen.getByLabelText('Stock'), '3')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe(`/products/${CREATED_ID}`)
    })
    expect(await screen.findByText('Product created.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Standing desk' })).toBeInTheDocument()
    const posts = api.requestsTo('POST', '/api/products')
    expect(posts).toHaveLength(1)
    expect(posts[0]?.authorization).toBe('Bearer test-token')
    expect(posts[0]?.body).toEqual({
      name: 'Standing desk',
      description: null,
      price: 499.9,
      stock: 3,
    })
  })
})

describe('Edit product', () => {
  it('pre-fills the form, saves the changes and navigates to the detail page', async () => {
    signedIn()
    const api = productsApi([existing])
    server.use(...api.handlers)
    const { user, router } = renderRoute(`/products/${existing.id}/edit`)

    expect(await screen.findByRole('heading', { name: 'Edit product' })).toBeInTheDocument()
    expect(await screen.findByLabelText('Name')).toHaveValue('Desk lamp')
    expect(screen.getByLabelText('Description')).toHaveValue('Warm light.')
    expect(screen.getByLabelText('Price')).toHaveValue('49.99')
    expect(screen.getByLabelText('Stock')).toHaveValue('7')

    await user.clear(screen.getByLabelText('Price'))
    await user.type(screen.getByLabelText('Price'), '59')
    await user.clear(screen.getByLabelText('Description'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe(`/products/${existing.id}`)
    })
    expect(await screen.findByText('Product updated.')).toBeInTheDocument()
    expect(await screen.findByText('$59.00')).toBeInTheDocument()
    const puts = api.requestsTo('PUT', `/api/products/${existing.id}`)
    expect(puts).toHaveLength(1)
    expect(puts[0]?.body).toEqual({ name: 'Desk lamp', description: null, price: 59, stock: 7 })
  })

  it('shows a not-found state when the product does not exist', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    renderRoute(`/products/${existing.id}/edit`)

    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
  })
})
