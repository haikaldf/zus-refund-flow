import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { resetDb } from '@/mocks/db'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  // Testing Library only cleans up by itself when Vitest globals are enabled, and they are not here.
  cleanup()
  server.resetHandlers()
  setScenario(null)
  resetDb()
})

afterAll(() => server.close())
