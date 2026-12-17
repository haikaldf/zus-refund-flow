import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './index.css'
import { createQueryClient } from './lib/queryClient'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

// There is no real backend, so the mock also runs in production. If it can't start (some private
// browsing modes block service workers) the page still renders and shows its own loading error.
try {
  const { startMockApi } = await import('./mocks/browser')
  await startMockApi()
} catch (error) {
  console.error('The mock API did not start', error)
}

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
