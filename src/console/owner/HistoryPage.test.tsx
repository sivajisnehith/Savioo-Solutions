// The owner's call history and a call's own page (Phase 3 step F-5).
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { CallSummary, OwnerCall } from '../api/types'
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
    summary: null,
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

  const summary: CallSummary = {
    status: 'ready',
    call_type: 'promotion',
    result: 'interested',
    happened: 'The customer asked about the fee.',
    next_step: 'Call on Friday 1 January after 5 pm with the fee.',
    unanswered: ['Is there a free trial?'],
    promised: ['The team will tell the fee.'],
    details: [{ key: 'best_time', text: 'after 5 pm' }],
  }

  function showCall(shown: CallSummary | null) {
    loggedIn()
    server.use(
      http.get(apiUrl('/calls/:id'), () => HttpResponse.json(call(1, { summary: shown }))),
      http.get(apiUrl('/calls/:id/transcript'), () =>
        HttpResponse.json({
          call_id: 'call_1',
          status: 'ended',
          complete: true,
          lines: [],
          poll_after_ms: null,
        }),
      ),
    )
    renderOwnerApp('/history/call_1')
  }

  it('shows the summary under the facts of the call', async () => {
    showCall(summary)
    const panel = await screen.findByRole('region', { name: 'Summary' })
    expect(panel.previousElementSibling).toBe(
      screen.getByRole('region', { name: 'About this call' }),
    )
    for (const text of [
      'Interested',
      'The customer asked about the fee.',
      'Call on Friday 1 January after 5 pm with the fee.',
      'Is there a free trial?',
      'The team will tell the fee.',
      'Best time',
      'after 5 pm',
    ]) {
      expect(within(panel).getByText(text)).toBeInTheDocument()
    }
    await expectNoA11yViolations(document.body)
  })

  it('says when there is nothing to do, and leaves out what is empty', async () => {
    showCall({ ...summary, next_step: null, unanswered: [], promised: [], details: [] })
    const panel = await screen.findByRole('region', { name: 'Summary' })
    expect(within(panel).getByText('Nothing to do.')).toBeInTheDocument()
    expect(within(panel).queryByText('Not answered')).not.toBeInTheDocument()
  })

  it.each([
    ['writing', 'The summary is being written…'],
    ['failed', 'The summary could not be written. Read what was said instead.'],
  ] as const)('explains a summary that is %s', async (status, text) => {
    showCall({ ...summary, status, result: null, happened: null, next_step: null })
    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('has no summary part for a call without one', async () => {
    showCall(null)
    await findHeading('Call with Customer 1')
    expect(screen.queryByRole('region', { name: 'Summary' })).not.toBeInTheDocument()
  })

  it('shows results in the list and can keep only what needs the team', async () => {
    const user = userEvent.setup()
    loggedIn()
    server.use(
      http.get(apiUrl('/calls'), ({ request }) => {
        const team = new URL(request.url).searchParams.get('needs_team') === 'true'
        const done = call(2, { summary: { ...summary, result: 'solved', next_step: null } })
        return HttpResponse.json({
          items: team ? [call(1, { summary })] : [call(1, { summary }), done],
          next_cursor: null,
        })
      }),
    )
    const { router } = renderOwnerApp('/history')
    expect(await screen.findByText('Solved')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Needs your team' }))
    await waitFor(() => expect(screen.queryByText('Solved')).not.toBeInTheDocument())
    expect(await screen.findByText('Interested')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?show=needs-team')
    expect(screen.getByRole('button', { name: 'Needs your team' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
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
