import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { resetSessionStoreForTests } from '@/lib/session/session-store'
import { server } from './server'

// The default 1s findBy* wait runs out on a cold first run (lazy routes + MSW); 5s removes the flakiness.
configure({ asyncUtilTimeout: 5000 })

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  sessionStorage.clear()
  localStorage.clear()
  resetSessionStoreForTests()
})

afterAll(() => {
  server.close()
})
