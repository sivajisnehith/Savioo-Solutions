import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'
import { isOwnerPath } from './lib/app-kind.ts'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element')

// Development-only component gallery; the condition is false in builds, so the bundler
// drops it entirely.
const UiPreview =
  import.meta.env.DEV && window.location.pathname.startsWith('/admin/__ui')
    ? lazy(() => import('./dev/UiPreview'))
    : null

createRoot(root).render(
  <StrictMode>
    {UiPreview ? (
      <Suspense>
        <UiPreview />
      </Suspense>
    ) : (
      <App router={await loadRouter()} />
    )}
  </StrictMode>,
)

/** Load only the route tree for the current application. */
async function loadRouter() {
  if (isOwnerPath(window.location.pathname)) {
    const { createOwnerRouter } = await import('./owner/router.tsx')
    return createOwnerRouter()
  }
  const { createAppRouter } = await import('./app/router.tsx')
  return createAppRouter()
}
