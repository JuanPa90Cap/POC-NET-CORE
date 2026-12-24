/**
 * Holds the access token in memory and mirrors it to sessionStorage so it survives a page
 * refresh but is dropped when the tab is closed. Expired sessions are never restored.
 */
export interface Session {
  accessToken: string
  /** ISO-8601 UTC timestamp at which the token stops being valid. */
  expiresAtUtc: string
}

export const SESSION_STORAGE_KEY = 'pocnet.auth.session'

type Listener = () => void

let current: Session | null = null
let loaded = false
const listeners = new Set<Listener>()

export function msUntilExpiry(session: Session, now = Date.now()): number {
  const expiresAt = Date.parse(session.expiresAtUtc)
  return Number.isNaN(expiresAt) ? 0 : expiresAt - now
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.accessToken === 'string' &&
    candidate.accessToken.length > 0 &&
    typeof candidate.expiresAtUtc === 'string'
  )
}

function safeStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    // Storage can be unavailable (privacy mode, sandboxed iframes); fall back to memory only.
    return null
  }
}

function readFromStorage(): Session | null {
  const storage = safeStorage()
  if (!storage) return null
  const raw = storage.getItem(SESSION_STORAGE_KEY)
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isSession(parsed) && msUntilExpiry(parsed) > 0) return parsed
  } catch {
    // Malformed payload: treat as no session.
  }
  storage.removeItem(SESSION_STORAGE_KEY)
  return null
}

function ensureLoaded(): void {
  if (loaded) return
  current = readFromStorage()
  loaded = true
}

function emit(): void {
  for (const listener of listeners) listener()
}

export const sessionStore = {
  /** The active session, or null when anonymous. Stable reference between changes. */
  get: (): Session | null => {
    ensureLoaded()
    return current
  },

  set: (session: Session): void => {
    loaded = true
    current = session
    safeStorage()?.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    emit()
  },

  clear: (): void => {
    loaded = true
    const hadSession = current !== null
    current = null
    safeStorage()?.removeItem(SESSION_STORAGE_KEY)
    if (hadSession) emit()
  },

  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

/** Forgets the in-memory state so the next read reloads from sessionStorage (tests only). */
export function resetSessionStoreForTests(): void {
  current = null
  loaded = false
  listeners.clear()
}
