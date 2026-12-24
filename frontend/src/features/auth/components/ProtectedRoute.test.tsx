import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession, TEST_EMAIL } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { meHandler } from '../test-handlers'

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
  it('redirects / to /products', async () => {
    const { router } = renderRoute('/')

    expect(await screen.findByRole('heading', { name: 'Products' })).toBeInTheDocument()
    expect(currentPath(router)).toBe('/products')
  })

  it('renders a 404 page for unknown routes', async () => {
    renderRoute('/does-not-exist')

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('shows Login/Register links when anonymous', async () => {
    renderRoute('/products')

    expect(await screen.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/register')
  })

  it('logs out from the user menu', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
    server.use(meHandler())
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
