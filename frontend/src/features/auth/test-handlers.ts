import { http, HttpResponse } from 'msw'
import { futureIso, PROBLEM_HEADERS, problem, TEST_EMAIL, TEST_USER_ID } from '@/test/fixtures'
import { apiUrl } from '@/test/server'

export const tokenResponse = (accessToken = 'issued-token') => ({
  accessToken,
  tokenType: 'Bearer',
  expiresAtUtc: futureIso(),
})

export const meHandler = (email = TEST_EMAIL) =>
  http.get(apiUrl('/api/auth/me'), ({ request }) =>
    request.headers.get('Authorization')
      ? HttpResponse.json({ userId: TEST_USER_ID, email })
      : new HttpResponse(null, { status: 401 }),
  )

export const problemResponse = (status: number, title: string, detail?: string) =>
  HttpResponse.json(problem(status, title, detail), { status, headers: PROBLEM_HEADERS })
