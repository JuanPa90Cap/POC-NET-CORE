import { sessionStore } from '@/lib/session/session-store'
import { ApiError, type ProblemDetails } from './errors'

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** Serialized as JSON when provided. */
  body?: unknown
  signal?: AbortSignal
  /** Do not attach the bearer token (e.g. login/register). */
  skipAuth?: boolean
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registers the callback invoked after an authenticated request gets a 401 (the session has
 * already been cleared at that point). Returns an unregister function.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

function resolveUrl(path: string): string {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
  return new URL(`${base}${path}`, window.location.origin).toString()
}

function isJson(response: Response): boolean {
  const contentType = response.headers.get('Content-Type') ?? ''
  return /\bjson\b/i.test(contentType)
}

async function readProblem(response: Response): Promise<ProblemDetails | null> {
  if (!isJson(response)) return null
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? body : null
  } catch {
    return null
  }
}

/** Performs a JSON request against the PocNet API and returns the parsed body. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, skipAuth = false } = options
  const headers = new Headers({ Accept: 'application/json, application/problem+json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  const token = skipAuth ? undefined : sessionStore.get()?.accessToken
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(resolveUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw ApiError.network()
  }

  if (!response.ok) {
    const problem = await readProblem(response)
    if (response.status === 401 && token) {
      sessionStore.clear()
      unauthorizedHandler?.()
    }
    throw ApiError.fromProblem(response.status, response.statusText, problem)
  }

  if (response.status === 204 || !isJson(response)) return undefined as T
  return (await response.json()) as T
}
