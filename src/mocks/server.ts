import { setupServer } from 'msw/node'
import { handlers } from './handlers'

/** The same mock API, for tests. */
export const server = setupServer(...handlers)
