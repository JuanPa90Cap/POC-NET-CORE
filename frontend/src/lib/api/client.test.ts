import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { SESSION_STORAGE_KEY, sessionStore } from '@/lib/session/session-store'
import { makeSession, PROBLEM_HEADERS, problem } from '@/test/fixtures'
import { apiUrl, server } from '@/test/server'
import { ApiError, apiRequest, getErrorMessage, setUnauthorizedHandler } from '.'

describe('apiRequest', () => {
  it('attaches the bearer token when a session exists and sends/receives JSON', async () => {
    sessionStore.set(makeSession({ accessToken: 'abc.def.ghi' }))
    let authorization: string | null = null
    let contentType: string | null = null
    let body: unknown = null
    server.use(
      http.post(apiUrl('/api/echo'), async ({ request }) => {
        authorization = request.headers.get('Authorization')
        contentType = request.headers.get('Content-Type')
        body = await request.json()
        return HttpResponse.json({ ok: true })
      }),
    )

    const result = await apiRequest<{ ok: boolean }>('/api/echo', {
      method: 'POST',
      body: { name: 'x' },
    })

    expect(result).toEqual({ ok: true })
    expect(authorization).toBe('Bearer abc.def.ghi')
    expect(contentType).toBe('application/json')
    expect(body).toEqual({ name: 'x' })
  })

  it('does not send an Authorization header without a session', async () => {
    let authorization: string | null = 'unset'
    server.use(
      http.get(apiUrl('/api/ping'), ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )

    await apiRequest('/api/ping')

    expect(authorization).toBeNull()
  })

  it('does not send the token when skipAuth is set', async () => {
    sessionStore.set(makeSession())
    let authorization: string | null = 'unset'
    server.use(
      http.post(apiUrl('/api/auth/login'), ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({})
      }),
    )

    await apiRequest('/api/auth/login', { method: 'POST', body: {}, skipAuth: true })

    expect(authorization).toBeNull()
  })

  it('returns undefined for 204 No Content', async () => {
    server.use(http.delete(apiUrl('/api/items/1'), () => new HttpResponse(null, { status: 204 })))

    await expect(apiRequest('/api/items/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('parses RFC 9457 problem details into an ApiError', async () => {
    server.use(
      http.post(apiUrl('/api/auth/register'), () =>
        HttpResponse.json(problem(409, 'Conflict', 'Email is already registered.'), {
          status: 409,
          headers: PROBLEM_HEADERS,
        }),
      ),
    )

    const error = await apiRequest('/api/auth/register', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 409,
      title: 'Conflict',
      detail: 'Email is already registered.',
    })
    expect(getErrorMessage(error)).toBe('Email is already registered.')
  })

  it('exposes validation errors and summarises them when there is no detail', async () => {
    server.use(
      http.post(apiUrl('/api/products'), () =>
        HttpResponse.json(
          {
            ...problem(400, 'One or more validation errors occurred.'),
            errors: { Name: ['The Name field is required.'] },
          },
          { status: 400, headers: PROBLEM_HEADERS },
        ),
      ),
    )

    const error = await apiRequest('/api/products', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    )

    expect(error).toMatchObject({
      status: 400,
      title: 'One or more validation errors occurred.',
      detail: undefined,
      errors: { Name: ['The Name field is required.'] },
    })
    expect(getErrorMessage(error)).toBe('The Name field is required.')
  })

  it('falls back to the status text when the error has no problem body', async () => {
    server.use(
      http.get(
        apiUrl('/api/broken'),
        () => new HttpResponse('boom', { status: 502, statusText: 'Bad Gateway' }),
      ),
    )

    const error = await apiRequest('/api/broken').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, title: 'Bad Gateway', detail: undefined })
    expect(getErrorMessage(error)).toBe('Bad Gateway')
  })

  it('reports network failures as a readable message', async () => {
    server.use(http.get(apiUrl('/api/offline'), () => HttpResponse.error()))

    const error = await apiRequest('/api/offline').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0 })
    expect(getErrorMessage(error)).toBe('Unable to reach the server. Check your connection.')
  })

  it('clears the session and notifies the unauthorized handler on 401 for an authenticated request', async () => {
    sessionStore.set(makeSession())
    const onUnauthorized = vi.fn()
    const unregister = setUnauthorizedHandler(onUnauthorized)
    server.use(http.get(apiUrl('/api/auth/me'), () => new HttpResponse(null, { status: 401 })))

    const error = await apiRequest('/api/auth/me').catch((e: unknown) => e)
    unregister()

    expect(error).toMatchObject({ status: 401 })
    expect(sessionStore.get()).toBeNull()
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('does not clear anything on 401 for an anonymous request', async () => {
    const onUnauthorized = vi.fn()
    const unregister = setUnauthorizedHandler(onUnauthorized)
    sessionStore.set(makeSession())
    server.use(
      http.post(apiUrl('/api/auth/login'), () =>
        HttpResponse.json(problem(401, 'Unauthorized', 'Invalid email or password.'), {
          status: 401,
          headers: PROBLEM_HEADERS,
        }),
      ),
    )

    const error = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: {},
      skipAuth: true,
    }).catch((e: unknown) => e)
    unregister()

    expect(getErrorMessage(error)).toBe('Invalid email or password.')
    expect(sessionStore.get()).not.toBeNull()
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
