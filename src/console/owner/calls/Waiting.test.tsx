// Calls that wait for a free line: the card after pressing Call, and the list.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { CallRequest } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { ownerMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { renderOwnerApp } from '../../test/render-app'

const WAITING: CallRequest = {
  request_id: '7a1f3f0c-0000-4000-8000-000000000001',
  status: 'waiting',
  customer_name: 'Asha',
  phone_masked: '*********3210',
  position: 2,
  expected_wait_seconds: 240,
  call_id: null,
  created_at: '2026-12-29T05:00:00Z',
  expires_at: '2026-12-29T05:30:00Z',
  poll_after_ms: 30,
}
const CALLED: CallRequest = {
  ...WAITING,
  status: 'called',
  position: null,
  expected_wait_seconds: null,
  call_id: 'call_01',
  poll_after_ms: null,
}

/** The owner is logged in, and pressing Call puts the customer in the queue. */
function setUp(states: CallRequest[] = [WAITING]) {
  let i = 0
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.post(apiUrl('/calls'), () =>
      HttpResponse.json(
        {
          call_id: null,
          request: WAITING,
          status: 'dialling',
          customer_name: 'Asha',
          phone_masked: WAITING.phone_masked,
          created_at: WAITING.created_at,
          replayed: false,
          poll_after_ms: 30,
        },
        { status: 202 },
      ),
    ),
    http.get(apiUrl('/call-requests/:id'), () =>
      HttpResponse.json(states[Math.min(i++, states.length - 1)]),
    ),
  )
}

async function pressCall(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText("Customer's name"), 'Asha')
  await user.type(screen.getByLabelText('Mobile number'), '98765 43210')
  await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Call now' }))
}

describe('a call that waits for the line', () => {
  it('shows its place, then becomes the live call by itself', async () => {
    const user = userEvent.setup()
    const next = { ...WAITING, position: 1, expected_wait_seconds: 0 }
    setUp([WAITING, WAITING, next, next, CALLED])
    server.use(
      http.get(apiUrl('/calls/:id'), ({ params }) =>
        params.id === 'active'
          ? undefined
          : HttpResponse.json({
              call_id: 'call_01',
              status: 'ringing',
              outcome: null,
              source: 'owner',
              customer_name: 'Asha',
              phone_masked: WAITING.phone_masked,
              created_at: WAITING.created_at,
              answered_at: null,
              ended_at: null,
              duration_seconds: null,
              charge_paise: null,
              summary: null,
              poll_after_ms: null,
            }),
      ),
      http.get(apiUrl('/calls/:id/transcript'), () =>
        HttpResponse.json({
          call_id: 'call_01',
          status: 'ringing',
          complete: false,
          lines: [],
          poll_after_ms: null,
        }),
      ),
    )
    renderOwnerApp('/')
    await pressCall(user)
    const card = await screen.findByRole('region', { name: 'Waiting to call Asha' })
    expect(within(card).getByText('1 call goes first, about 4 min.')).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
    expect(await screen.findByText('Next in line, any moment now.')).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Calling Asha' })).toBeInTheDocument()
  })

  it('can be cancelled', async () => {
    const user = userEvent.setup()
    setUp()
    server.use(
      http.post(apiUrl('/call-requests/:id/cancel'), () => {
        const cancelled = { ...WAITING, status: 'cancelled', position: null, poll_after_ms: null }
        server.use(http.get(apiUrl('/call-requests/:id'), () => HttpResponse.json(cancelled)))
        return HttpResponse.json(cancelled)
      }),
    )
    renderOwnerApp('/')
    await pressCall(user)
    await user.click(await screen.findByRole('button', { name: 'Cancel this call' }))
    expect(await screen.findByText('Call cancelled')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to the form' }))
    expect(await screen.findByLabelText("Customer's name")).toHaveValue('')
  })

  it('says why it was not called', async () => {
    const user = userEvent.setup()
    setUp([{ ...WAITING, status: 'expired', position: null, poll_after_ms: null }])
    renderOwnerApp('/')
    await pressCall(user)
    expect(await screen.findByText('The line stayed busy for too long')).toBeInTheDocument()
  })

  it('a customer already in line is shown instead of an error', async () => {
    const user = userEvent.setup()
    setUp()
    server.use(
      http.post(apiUrl('/calls'), () =>
        apiError(409, 'CALL_ALREADY_WAITING', 'Already waiting.', {
          request_id: WAITING.request_id,
        }),
      ),
    )
    renderOwnerApp('/')
    await pressCall(user)
    expect(await screen.findByRole('region', { name: 'Waiting to call Asha' })).toBeInTheDocument()
  })
})

describe('the list of waiting calls', () => {
  it('stands under the form and drops a cancelled call', async () => {
    const user = userEvent.setup()
    setUp()
    let items = [WAITING, { ...WAITING, request_id: 'other', customer_name: 'Ravi', position: 3 }]
    server.use(
      http.get(apiUrl('/call-requests'), () => HttpResponse.json({ items })),
      http.post(apiUrl('/call-requests/:id/cancel'), ({ params }) => {
        items = items.filter((r) => r.request_id !== params.id)
        return HttpResponse.json({ ...WAITING, status: 'cancelled' })
      }),
    )
    renderOwnerApp('/')
    const list = await screen.findByRole('region', { name: 'Waiting calls' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByLabelText("Customer's name")).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
    await user.click(within(list).getByRole('button', { name: 'Cancel the call to Asha' }))
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1))
    expect(within(list).getByText('Ravi')).toBeInTheDocument()
  })

  it('a call that already started says it is too late', async () => {
    const user = userEvent.setup()
    setUp()
    let items = [WAITING]
    server.use(
      http.get(apiUrl('/call-requests'), () => HttpResponse.json({ items })),
      http.post(apiUrl('/call-requests/:id/cancel'), () => {
        items = []
        return apiError(409, 'INVALID_STATE', 'Too late to cancel: this call is already starting.')
      }),
    )
    renderOwnerApp('/')
    await user.click(await screen.findByRole('button', { name: 'Cancel the call to Asha' }))
    expect(await screen.findByText(/Too late to cancel/)).toBeInTheDocument()
  })

  it('a server without the queue shows just the form', async () => {
    setUp()
    server.use(http.get(apiUrl('/call-requests'), () => apiError(404, 'NOT_FOUND', 'Not found.')))
    renderOwnerApp('/')
    expect(await screen.findByLabelText("Customer's name")).toBeInTheDocument()
    expect(screen.queryByText(/could not be loaded/)).not.toBeInTheDocument()
  })
})
