import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession, TEST_EMAIL, VALID_PASSWORD } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { makeProduct, makeProducts, productsApi } from '@/features/products/test-handlers'
import { meHandler, tokenResponse } from '../test-handlers'

function signedIn() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
}

describe('ProtectedRoute', () => {
  it('redirects anonymous users to login with the original path as redirect', async () => {
    const { router } = renderRoute('/profile?tab=details')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/login?redirect=%2Fprofile%3Ftab%3Ddetails')
  })

  it('renders the protected page for an authenticated user', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
    server.use(meHandler())
    const { router } = renderRoute('/profile')

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    expect((await screen.findAllByText(TEST_EMAIL)).length).toBeGreaterThan(0)
    expect(currentPath(router)).toBe('/profile')
  })

  it('sends the user to login when the API rejects the token with 401', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
    server.use(http.get(apiUrl('/api/auth/me'), () => new HttpResponse(null, { status: 401 })))
    const { router } = renderRoute('/profile')

    await waitFor(() => {
      expect(currentPath(router)).toBe('/login?redirect=%2Fprofile')
    })
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})

describe('App routes', () => {
  it('redirects / to /products for a signed-in user', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    const { router } = renderRoute('/')

    expect(await screen.findByRole('heading', { name: 'Products' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/products')
  })

  it('sends anonymous visitors of / to login with /products as redirect', async () => {
    const api = productsApi(makeProducts(1))
    server.use(...api.handlers)
    const { router } = renderRoute('/')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/login?redirect=%2Fproducts')
    expect(api.requests).toHaveLength(0)
  })

  it('redirects anonymous visitors of the product list to login, keeping the query', async () => {
    const api = productsApi(makeProducts(1))
    server.use(...api.handlers)
    const { router } = renderRoute('/products?page=2&pageSize=10')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(currentPath(router)).toBe(
      `/login?redirect=${encodeURIComponent('/products?page=2&pageSize=10')}`,
    )
    expect(screen.queryByRole('list', { name: 'Products' })).not.toBeInTheDocument()
    expect(api.requests).toHaveLength(0)
  })

  it('redirects anonymous visitors of a product detail page to login', async () => {
    const product = makeProduct()
    const api = productsApi([product])
    server.use(...api.handlers)
    const { router } = renderRoute(`/products/${product.id}`)

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(currentPath(router)).toBe(
      `/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`,
    )
    expect(screen.queryByRole('heading', { name: product.name })).not.toBeInTheDocument()
    expect(api.requests).toHaveLength(0)
  })

  it('returns to the product list after logging in from the redirect', async () => {
    const api = productsApi(makeProducts(2))
    server.use(
      ...api.handlers,
      http.post(apiUrl('/api/auth/login'), () => HttpResponse.json(tokenResponse('fresh-token'))),
      meHandler(),
    )
    const { user, router } = renderRoute('/products')

    await user.type(await screen.findByLabelText('Email'), TEST_EMAIL)
    await user.type(screen.getByLabelText('Password'), VALID_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products')
    })
    expect(await screen.findByRole('list', { name: 'Products' })).toBeInTheDocument()
    const lists = api.requestsTo('GET', '/api/products')
    expect(lists.length).toBeGreaterThan(0)
    expect(lists.every((r) => r.authorization === 'Bearer fresh-token')).toBe(true)
  })

  it('renders a 404 page for unknown routes', async () => {
    renderRoute('/does-not-exist')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('shows Login/Register links when anonymous', async () => {
    renderRoute('/login')

    expect(await screen.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register')
  })

  it('logs out from the user menu', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    const { user, router } = renderRoute('/products')

    await user.click(await screen.findByRole('button', { name: /account menu/i }))
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/login')
    })
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(await screen.findByRole('link', { name: 'Register' })).toBeInTheDocument()
  })
})
