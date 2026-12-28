import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { makeSession } from '@/test/fixtures'
import { renderRoute } from '@/test/render'
import { server } from '@/test/server'
import { meHandler } from '@/features/auth/test-handlers'
import { makeProduct, productsApi } from '@/features/products/test-handlers'

function signedIn() {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
  server.use(meHandler())
}

async function tabBar() {
  return screen.findByRole('navigation', { name: 'Main (mobile)' })
}

describe('App shell navigation', () => {
  it('renders a mobile tab bar linking to Products and Profile, marking the current page', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    renderRoute('/products')

    const tabs = await tabBar()
    const products = within(tabs).getByRole('link', { name: 'Products' })
    expect(products).toHaveAttribute('href', '/products')
    expect(products).toHaveAttribute('aria-current', 'page')
    const profile = within(tabs).getByRole('link', { name: 'Profile' })
    expect(profile).toHaveAttribute('href', '/profile')
    expect(profile).not.toHaveAttribute('aria-current')
  })

  it('hides the app navigation from anonymous visitors, since every destination needs login', async () => {
    renderRoute('/login')

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main (mobile)' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Products' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'New product' })).not.toBeInTheDocument()
    // The logo stays as the way home (it resolves to login for anonymous visitors).
    expect(screen.getByRole('link', { name: 'PocNet' })).toHaveAttribute('href', '/')
  })

  it('keeps Products current on a product detail page', async () => {
    signedIn()
    const product = makeProduct()
    server.use(...productsApi([product]).handlers)
    renderRoute(`/products/${product.id}`)

    expect(await screen.findByRole('heading', { name: product.name })).toBeInTheDocument()
    const tabs = await tabBar()
    expect(within(tabs).getByRole('link', { name: 'Products' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('offers New product to signed-in users and marks Profile current on the profile page', async () => {
    signedIn()
    renderRoute('/profile')

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument()
    const tabs = await tabBar()
    expect(within(tabs).getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(tabs).getByRole('link', { name: 'Products' })).not.toHaveAttribute('aria-current')
    expect(within(tabs).getByRole('link', { name: 'New product' })).toHaveAttribute(
      'href',
      '/products/new',
    )
  })

  it('marks New product, not Products, as current on the create page', async () => {
    signedIn()
    renderRoute('/products/new')

    expect(await screen.findByRole('heading', { name: 'New product' })).toBeInTheDocument()
    const tabs = await tabBar()
    expect(within(tabs).getByRole('link', { name: 'New product' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(tabs).getByRole('link', { name: 'Products' })).not.toHaveAttribute('aria-current')
  })

  it('keeps the desktop "Main" navigation with the current page marked', async () => {
    signedIn()
    server.use(...productsApi([]).handlers)
    renderRoute('/products')

    const main = await screen.findByRole('navigation', { name: 'Main' })
    expect(within(main).getByRole('link', { name: 'Products' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(main).getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile')
  })
})
