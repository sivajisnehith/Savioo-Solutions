// The owner's call history and a call's own page (Phase 3 step F-5).
import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { OwnerCall } from '../api/types'
import { ownerMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { currentPath, findHeading, renderOwnerApp } from '../test/render-app'

afterEach(() => window.history.replaceState(null, '', '/'))

function call(n: number, extra: Partial<OwnerCall> = {}): OwnerCall {
  return {
    call_id: `call_${n}`,
    status: 'ended',
    outcome: 'answered',
    source: 'owner',
    customer_name: `Customer ${n}`,
    phone_masked: `*********${String(1000 + n)}`,
    created_at: '2026-12-13T05:01:00Z',
    answered_at: '2026-12-13T05:01:05Z',
    ended_at: '2026-12-13T05:03:10Z',
    duration_seconds: 125,
    charge_paise: 3000,
    poll_after_ms: null,
    ...extra,
  }
}

function loggedIn() {
  server.use(http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)))
}

describe('call history', () => {
  it('lists calls newest first and pages through older ones', async () => {
    const user = userEvent.setup()
    loggedIn()
    const cursors: (string | null)[] = []
    server.use(
      http.get(apiUrl('/calls'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        cursors.push(cursor)
        return cursor
          ? HttpResponse.json({
              items: [call(3, { outcome: 'not_answered', duration_seconds: null })],
              next_cursor: null,
            })
          : HttpResponse.json({
              items: [call(1), call(2, { customer_name: null })],
              next_cursor: 'page-2',
            })
      }),
    )
    renderOwnerApp('/history')
    await findHeading('Calls')
    const list = await screen.findByRole('list', { name: 'Calls' })
    const rows = within(list).getAllByRole('link')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Customer 1')
    expect(rows[0]).toHaveTextContent('Answered')
    for (const part of ['13 Dec, 10:31 am', 'ending 1001', '2:05', '₹30']) {
      expect(rows[0]).toHaveTextContent(part)
    }
    expect(rows[1]).toHaveTextContent('No name given')
    await expectNoA11yViolations(document.body)

    await user.click(screen.getByRole('button', { name: 'Show older calls' }))
    expect(await within(list).findByText('Customer 3')).toBeInTheDocument()
    expect(within(list).getByText('Not answered')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show older calls' })).not.toBeInTheDocument()
    expect(cursors).toEqual([null, 'page-2'])
  })

  it('with no calls yet, points to the Call page', async () => {
    loggedIn()
    renderOwnerApp('/history')
    expect(await screen.findByText('No calls yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Call a customer' })).toHaveAttribute('href', '/')
  })

  it('opens a call with its transcript', async () => {
    const user = userEvent.setup()
    loggedIn()
    server.use(
      http.get(apiUrl('/calls'), () => HttpResponse.json({ items: [call(1)], next_cursor: null })),
      http.get(apiUrl('/calls/:id'), ({ params }) =>
        params.id === 'active' ? undefined : HttpResponse.json(call(1)),
      ),
      http.get(apiUrl('/calls/:id/transcript'), () =>
        HttpResponse.json({
          call_id: 'call_1',
          status: 'ended',
          complete: true,
          lines: [
            { seq: 1, turn: 0, speaker: 'agent', text: 'Namaste.', interrupted: false },
            { seq: 2, turn: 1, speaker: 'customer', text: 'Kaun?', interrupted: true },
          ],
          poll_after_ms: null,
        }),
      ),
    )
    const { router } = renderOwnerApp('/history')
    await user.click(await screen.findByRole('link', { name: /Customer 1/ }))
    await findHeading('Call with Customer 1')
    expect(currentPath(router)).toBe('/history/call_1')
    expect(document.title).toBe('Call with Customer 1 · Vaani')
    expect(screen.getByText('2 min 5 s')).toBeInTheDocument()
    expect(screen.getByText('Cost').nextSibling).toHaveTextContent('₹30')
    expect(screen.getByText('From this app')).toBeInTheDocument()
    const log = await screen.findByRole('log', { name: 'Transcript' })
    expect(within(log).getByText('Namaste.')).toBeInTheDocument()
    expect(within(log).getByText('(cut off)')).toBeInTheDocument()
    // The Calls section stays marked while reading one of its calls.
    expect(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', {
        name: 'Calls',
      }),
    ).toHaveAttribute('aria-current', 'page')
    await expectNoA11yViolations(document.body)
  })

  it("another business's call is simply not found", async () => {
    loggedIn()
    server.use(
      http.get(apiUrl('/calls/:id'), ({ params }) =>
        params.id === 'active' ? undefined : apiError(404, 'NOT_FOUND', 'Call not found.'),
      ),
    )
    renderOwnerApp('/history/call_of_someone_else')
    expect(await screen.findByText('This call was not found.')).toBeInTheDocument()
    expect(document.title).toBe('Call not found · Vaani')
    expect(screen.getByRole('link', { name: 'All calls' })).toHaveAttribute('href', '/history')
  })
})
