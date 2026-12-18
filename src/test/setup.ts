import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { useRefundFlow } from '@/features/refund/store'
import { resetDb } from '@/mocks/db'
import { setScenario } from '@/mocks/scenarios'
import { server } from '@/mocks/server'

// jsdom has no layout or pointer capture, which Radix's dropdown calls.
Element.prototype.scrollIntoView = () => {}
Element.prototype.hasPointerCapture = () => false
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  // Testing Library only cleans up by itself when Vitest globals are enabled, and they are not here.
  cleanup()
  server.resetHandlers()
  setScenario(null)
  resetDb()
  useRefundFlow.getState().close()
})

afterAll(() => server.close())
