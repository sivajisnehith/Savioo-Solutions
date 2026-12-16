import { useState, type ComponentProps } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from '../api/queryClient'
import { ToastProvider } from '../components/ui'
import { redirectToLogin } from './session-ended'

export function App({
  router,
}: {
  readonly router: ComponentProps<typeof RouterProvider>['router']
}) {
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
