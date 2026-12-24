import type { Session } from '@/lib/session/session-store'

export const TEST_EMAIL = 'ada@example.com'
export const TEST_USER_ID = '3f8c2a9e-1b7d-4c55-9a0e-6d2f4b8e1c11'
export const VALID_PASSWORD = 'Str0ng!Pass'

export function futureIso(msFromNow = 60 * 60 * 1000): string {
  return new Date(Date.now() + msFromNow).toISOString()
}

export function pastIso(msAgo = 60 * 1000): string {
  return new Date(Date.now() - msAgo).toISOString()
}

export function makeSession(overrides: Partial<Session> = {}): Session {
  return { accessToken: 'test-token', expiresAtUtc: futureIso(), ...overrides }
}

export function problem(status: number, title: string, detail?: string) {
  return {
    type: 'https://tools.ietf.org/html/rfc9110',
    title,
    status,
    ...(detail === undefined ? {} : { detail }),
  }
}

export const PROBLEM_HEADERS = { 'Content-Type': 'application/problem+json' }
