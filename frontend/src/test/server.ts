import { setupServer } from 'msw/node'

/** Shared MSW server. Tests register their own handlers with `server.use(...)`. */
export const server = setupServer()

/** Absolute URL for an API path, matching how the client resolves same-origin requests. */
export function apiUrl(path: string): string {
  return new URL(path, window.location.origin).toString()
}
