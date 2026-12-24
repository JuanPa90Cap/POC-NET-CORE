/** Active-state rules shared by the desktop nav and the mobile tab bar. */
export const isProductsSection = (pathname: string) =>
  pathname === '/products' || pathname.startsWith('/products/')

export const isCreateProduct = (pathname: string) => pathname === '/products/new'

export const isProfile = (pathname: string) =>
  pathname === '/profile' || pathname.startsWith('/profile/')

/** Two-letter avatar initials from an email: "catalog.admin@x" → "CA", "ada@x" → "AD". */
export function initialsFor(email: string | undefined): string {
  const local = (email ?? '').split('@')[0] ?? ''
  const parts = local.split(/[._+-]+/).filter(Boolean)
  const letters =
    parts.length >= 2 ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}` : local.slice(0, 2)
  return letters.toUpperCase() || '?'
}
