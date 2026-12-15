import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw/server'

// jsdom lacks a few browser APIs that Radix calls during pointer and focus handling.
// No-op stand-ins: the tests check behaviour, not pointer capture or scrolling.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// findBy* and waitFor give up after 1 s by default. With every test file running at
// once, a lazily loaded page can take longer to appear, and the test failed though
// nothing was wrong (AgentSection, KnowledgeSection). A real failure still fails, later.
configure({ asyncUtilTimeout: 5_000 })

// Any request without a handler fails the test: no silent real network.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())
