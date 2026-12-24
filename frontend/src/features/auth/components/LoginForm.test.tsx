import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { TEST_EMAIL, TEST_USER_ID, VALID_PASSWORD } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { meHandler, problemResponse, tokenResponse } from '../test-handlers'

function loginForm() {
  return screen.getByRole('form', { name: 'Log in' })
}

describe('LoginForm', () => {
  it('shows validation messages, marks fields invalid and focuses the first error', async () => {
    const { user } = renderRoute('/login')

    await user.click(await screen.findByRole('button', { name: 'Log in' }))

    const email = screen.getByLabelText('Email')
    const password = screen.getByLabelText('Password')
    expect(await screen.findByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Email is required.')
    expect(email).toHaveFocus()
  })

  it('rejects a malformed email without calling the API', async () => {
    const { user } = renderRoute('/login')

    await user.type(await screen.findByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Password'), 'whatever')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
  })

  it('shows the server detail on 401 and stays anonymous', async () => {
    server.use(
      http.post(apiUrl('/api/auth/login'), () =>
        problemResponse(401, 'Unauthorized', 'Invalid email or password.'),
      ),
    )
    const { user, router } = renderRoute('/login')

    await user.type(await screen.findByLabelText('Email'), TEST_EMAIL)
    await user.type(screen.getByLabelText('Password'), 'Wrong!Pass1')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await within(loginForm()).findByText('Invalid email or password.')).toBeInTheDocument()
    expect(currentPath(router)).toBe('/login')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('stores the session and navigates to the redirect target on success', async () => {
    let sentBody: unknown = null
    server.use(
      http.post(apiUrl('/api/auth/login'), async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(tokenResponse('fresh-token'))
      }),
      meHandler(),
    )
    const { user, router } = renderRoute('/login?redirect=%2Fprofile')

    await user.type(await screen.findByLabelText('Email'), TEST_EMAIL)
    await user.type(screen.getByLabelText('Password'), VALID_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/profile')
    })
    expect(sentBody).toEqual({ email: TEST_EMAIL, password: VALID_PASSWORD })
    expect(await screen.findByText(TEST_USER_ID)).toBeInTheDocument()
    expect(JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toMatchObject({
      accessToken: 'fresh-token',
    })
  })

  it('ignores an external redirect target and falls back to products', async () => {
    server.use(http.post(apiUrl('/api/auth/login'), () => HttpResponse.json(tokenResponse())))
    const { user, router } = renderRoute('/login?redirect=%2F%2Fevil.example.com')

    await user.type(await screen.findByLabelText('Email'), TEST_EMAIL)
    await user.type(screen.getByLabelText('Password'), VALID_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products')
    })
  })
})
