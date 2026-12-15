import { useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '../api/queryClient'
import { ToastProvider } from '../components/ui'
import { isOwnerPath } from '../lib/app-kind'
import { createOwnerRouter } from '../owner/router'
import { createAppRouter } from './router'
import { redirectToLogin } from './session-ended'

export function App() {
  // One build serves both apps: owners at /app, staff at /admin (plan E5).
  const [router] = useState(() =>
    isOwnerPath(window.location.pathname) ? createOwnerRouter() : createAppRouter(),
  )
  const [queryClient] = useState(() =>
    createQueryClient({ onSessionEnded: () => redirectToLogin(router) }),
  )
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  )
}
