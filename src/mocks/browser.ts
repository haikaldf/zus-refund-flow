import { setupWorker } from 'msw/browser'
import { resetDb } from './db'
import { handlers } from './handlers'
import { isScenario, setScenario } from './scenarios'

export async function startMockApi() {
  setScenario(new URLSearchParams(window.location.search).get('mock'))
  if (isScenario('reset')) resetDb()

  await setupWorker(...handlers).start({
    // The app can be served from a sub-path, as it is on GitHub Pages.
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
    quiet: true,
  })
}
