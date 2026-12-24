import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SESSION_STORAGE_KEY } from '@/lib/session/session-store'
import { futureIso, makeSession, pastIso } from '@/test/fixtures'
import { createTestQueryClient } from '@/test/render'
import { useAuth } from './auth-context'
import { AuthProvider } from './AuthProvider'

function Probe() {
  const { session, isAuthenticated, signIn, signOut } = useAuth()
  return (
    <div>
      <p data-testid="status">{isAuthenticated ? 'authenticated' : 'anonymous'}</p>
      <p data-testid="token">{session?.accessToken ?? ''}</p>
      <button
        type="button"
        onClick={() => {
          signIn({ accessToken: 'new-token', tokenType: 'Bearer', expiresAtUtc: futureIso() })
        }}
      >
        sign in
      </button>
      <button type="button" onClick={signOut}>
        sign out
      </button>
    </div>
  )
}

function renderProvider() {
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function storedSession(): unknown {
  const raw = sessionStorage.getItem(SESSION_STORAGE_KEY)
  return raw === null ? null : JSON.parse(raw)
}

afterEach(() => {
  vi.useRealTimers()
})

describe('AuthProvider', () => {
  it('starts anonymous when nothing is stored', () => {
    renderProvider()

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
  })

  it('keeps the token in memory and persists it to sessionStorage (not localStorage) on sign in', async () => {
    const user = userEvent.setup()
    renderProvider()

    await user.click(screen.getByRole('button', { name: 'sign in' }))

    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    expect(screen.getByTestId('token')).toHaveTextContent('new-token')
    expect(storedSession()).toMatchObject({ accessToken: 'new-token' })
    expect(localStorage.length).toBe(0)
  })

  it('restores a non-expired session from sessionStorage on load', () => {
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(makeSession({ accessToken: 'restored-token' })),
    )

    renderProvider()

    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')
    expect(screen.getByTestId('token')).toHaveTextContent('restored-token')
  })

  it('does not restore an expired session and removes it from sessionStorage', () => {
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(makeSession({ accessToken: 'stale', expiresAtUtc: pastIso() })),
    )

    renderProvider()

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('ignores malformed stored data', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, '{not json')

    renderProvider()

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('clears memory and sessionStorage on sign out', async () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(makeSession()))
    const user = userEvent.setup()
    renderProvider()

    await user.click(screen.getByRole('button', { name: 'sign out' }))

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(screen.getByTestId('token')).toHaveTextContent('')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('signs out automatically when the token expires', () => {
    vi.useFakeTimers()
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(makeSession({ expiresAtUtc: futureIso(5_000) })),
    )
    renderProvider()
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated')

    act(() => {
      vi.advanceTimersByTime(5_001)
    })

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous')
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})
