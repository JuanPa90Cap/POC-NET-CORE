import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { TEST_EMAIL, VALID_PASSWORD } from '@/test/fixtures'
import { currentPath, renderRoute } from '@/test/render'
import { apiUrl, server } from '@/test/server'
import { problemResponse, tokenResponse } from '../test-handlers'

function registerForm() {
  return screen.getByRole('form', { name: 'Create account' })
}

async function submitWithPassword(password: string, confirm = password) {
  const view = renderRoute('/register')
  const { user } = view
  await user.type(await screen.findByLabelText('Email'), TEST_EMAIL)
  await user.type(screen.getByLabelText('Password'), password)
  await user.type(screen.getByLabelText('Confirm password'), confirm)
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  return view
}

describe('RegisterForm', () => {
  it.each([
    ['Sh0rt!', 'Password must be at least 8 characters.'],
    ['NoDigits!here', "Password must contain at least one digit ('0'-'9')."],
    ['UPPER123!', "Password must contain at least one lowercase letter ('a'-'z')."],
    ['lower123!', "Password must contain at least one uppercase letter ('A'-'Z')."],
    ['NoSymbol123', 'Password must contain at least one non-alphanumeric character.'],
  ])('rejects %s with "%s"', async (password, message) => {
    await submitWithPassword(password)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('requires the confirmation to match', async () => {
    await submitWithPassword(VALID_PASSWORD, 'Different!1')

    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows the server detail on 409 and stays on the page', async () => {
    server.use(
      http.post(apiUrl('/api/auth/register'), () =>
        problemResponse(409, 'Conflict', 'Email is already registered.'),
      ),
    )

    const { router } = await submitWithPassword(VALID_PASSWORD)

    expect(
      await within(registerForm()).findByText('Email is already registered.'),
    ).toBeInTheDocument()
    expect(currentPath(router)).toBe('/register')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('signs the new user in and navigates to products on success', async () => {
    let sentBody: unknown = null
    server.use(
      http.post(apiUrl('/api/auth/register'), async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(tokenResponse('new-user-token'))
      }),
    )

    const { router } = await submitWithPassword(VALID_PASSWORD)

    await waitFor(() => {
      expect(currentPath(router)).toBe('/products')
    })
    expect(sentBody).toEqual({ email: TEST_EMAIL, password: VALID_PASSWORD })
    expect(JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toMatchObject({
      accessToken: 'new-user-token',
    })
  })
})
