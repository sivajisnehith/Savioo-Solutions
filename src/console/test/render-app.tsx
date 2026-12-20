// Renders the real routes at a path, with a fresh query cache and session, for screen
// tests against the MSW fake backend.
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { api } from '../api/client'
import { createQueryClient } from '../api/queryClient'
import { routes } from '../app/router'
import { ownerRoutes } from '../owner/router'
import { redirectToLogin } from '../app/session-ended'
import { ToastProvider } from '../components/ui'

/** The owner app (/app) at a path inside it, e.g. renderOwnerApp('/login'). */
export function renderOwnerApp(path: string) {
  return renderApp(path, ownerRoutes)
}

export function renderApp(path: string, appRoutes = routes) {
  api.setSession(null)
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] })
  const queryClient = createQueryClient({ onSessionEnded: () => redirectToLogin(router) })
  // Tests should not wait for retries.
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { router, queryClient }
}

/** The current in-app path and query, e.g. "/audit?action=auth.login". */
export function currentPath(router: ReturnType<typeof renderApp>['router']): string {
  const { pathname, search } = router.state.location
  return pathname + search
}

/** Whole-app tests chain several fake requests, and the first visit to a lazy page loads
 * its code: allow for a slow CI machine running test files in parallel (the default
 * wait is 1 s; it returns as soon as the page is there). */
const PAGE_WAIT_MS = 10_000

export const findHeading = (name: string | RegExp) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: PAGE_WAIT_MS })
