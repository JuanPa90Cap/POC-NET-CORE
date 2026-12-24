import { apiRequest } from '@/lib/api'
import type { AuthResponse, Credentials, CurrentUser } from './types'

export function login(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: credentials,
    skipAuth: true,
  })
}

export function register(credentials: Credentials): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: credentials,
    skipAuth: true,
  })
}

export function getCurrentUser(signal?: AbortSignal): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/api/auth/me', { signal })
}
