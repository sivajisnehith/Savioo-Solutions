import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app/App'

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
      <App />
    )}
  </StrictMode>,
)
