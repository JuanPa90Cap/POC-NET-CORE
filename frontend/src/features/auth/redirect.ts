export const DEFAULT_REDIRECT = '/products'

/**
 * Returns a safe in-app redirect target. Only same-origin absolute paths are accepted, so a
 * crafted `?redirect=//evil.example` cannot send the user off-site.
 */
export function getSafeRedirect(value: string | null): string {
  if (!value?.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return DEFAULT_REDIRECT
  }
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/register')) {
    return DEFAULT_REDIRECT
  }
  return value
}

export function buildLoginPath(redirectTo: string): string {
  return `/login?redirect=${encodeURIComponent(redirectTo)}`
}
