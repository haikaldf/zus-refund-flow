import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/app/App'
import { createQueryClient } from '@/lib/queryClient'

/** Renders the whole app against the mock API, with a fresh cache and no wait between retries. */
export function renderApp() {
  render(
    <QueryClientProvider client={createQueryClient({ retryDelay: 0 })}>
      <App />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}
