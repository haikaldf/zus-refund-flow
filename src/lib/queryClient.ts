import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './http'

/** Worth one more try only when the same request could work a moment later. */
function isTemporary(error: Error) {
  return error instanceof ApiError && (error.status === null || error.status >= 500)
}

/**
 * Mutations are never retried automatically: staff decide whether to send a refund again.
 *
 * `networkMode: 'always'` makes requests fail straight away when offline. By default TanStack Query
 * would hold a refund back without saying so, and send it by itself once the connection returns.
 */
export function createQueryClient({ retryDelay = 1000 } = {}) {
  return new QueryClient({
    defaultOptions: {
      mutations: { networkMode: 'always' },
      queries: {
        networkMode: 'always',
        retry: (failures, error) => failures < 1 && isTemporary(error),
        retryDelay,
      },
    },
  })
}
