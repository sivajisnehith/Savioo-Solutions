// Starting a call from the owner app (Phase 3 step F-3).
import { http, HttpResponse } from 'msw'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OwnerCall } from '../api/types'
import { ownerMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { renderOwnerApp } from '../test/render-app'

afterEach(() => {
  vi.useRealTimers()
  window.history.replaceState(null, '', '/')
})

const LIVE: OwnerCall = {
  call_id: 'call_01',
  status: 'ringing',
  outcome: null,
  source: 'owner',
  customer_name: 'Asha',
  phone_masked: '*********3210',
  created_at: '2026-12-13T05:00:00Z',
  answered_at: null,
  ended_at: null,
  duration_seconds: null,
  charge_paise: null,
  summary: null,
  poll_after_ms: 30, // fast, so tests see the call move on
}

const ENDED: OwnerCall = {
  ...LIVE,
  status: 'ended',
  outcome: 'answered',
  answered_at: '2026-12-13T05:00:03Z',
  ended_at: '2026-12-13T05:00:12Z',
  duration_seconds: 9,
  poll_after_ms: null,
}

const LINES = [
  { seq: 1, turn: 0, speaker: 'agent' as const, text: 'Namaste Asha.', interrupted: false },
  { seq: 2, turn: 1, speaker: 'customer' as const, text: 'Haan, boliye.', interrupted: false },
]

/** GET /calls/call_01 answers with each state in turn, then keeps the last; the
 * transcript has as many lines as the state's position says. */
function callGoes(states: OwnerCall[], linesPerState: number[] = states.map(() => 0)) {
  let i = 0
  let j = 0
  server.use(
    http.get(apiUrl('/calls/:id'), ({ params }) =>
      // Not /calls/active: that one is answered by the next handler.
      params.id === 'active'
        ? undefined
        : HttpResponse.json(states[Math.min(i++, states.length - 1)]),
    ),
    http.get(apiUrl('/calls/:id/transcript'), () => {
      const k = Math.min(j++, states.length - 1)
      const ended = states[k]!.status === 'ended'
      return HttpResponse.json({
        call_id: 'call_01',
        status: states[k]!.status,
        complete: ended,
        lines: LINES.slice(0, linesPerState[k]),
        poll_after_ms: ended ? null : 30,
      })
    }),
  )
}

type Sent = { body: unknown; key: string | null }

/** The owner is logged in; POST /calls answers with `answer` and records each request. */
function setUp(answer: () => Response = () => started()): Sent[] {
  const sent: Sent[] = []
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.post(apiUrl('/calls'), async ({ request }) => {
      sent.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') })
      return answer()
    }),
  )
  return sent
}

function started(): Response {
  return HttpResponse.json(
    {
      call_id: 'call_01',
      status: 'dialling',
      customer_name: 'Asha',
      phone_masked: '*********3210',
      created_at: '2026-12-13T05:00:00Z',
      replayed: false,
      poll_after_ms: 30,
    },
    { status: 202 },
  )
}

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  { name = 'Asha', phone = '98765 43210', consent = true } = {},
) {
  if (name) await user.type(screen.getByLabelText("Customer's name"), name)
  if (phone) await user.type(screen.getByLabelText('Mobile number'), phone)
  if (consent) await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Call now' }))
}

describe('call form', () => {
  it('starts a call with a request key and shows it going on', async () => {
    const user = userEvent.setup()
    const sent = setUp()
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    expect(
      screen.getByRole('checkbox', {
        name: 'The customer agreed to get a call from Demo Kirana.',
      }),
    ).not.toBeChecked()
    expect(screen.getByLabelText('Mobile number')).toHaveAttribute('type', 'tel')
    await expectNoA11yViolations(document.body)

    callGoes([LIVE])
    await fillAndSubmit(user, { name: '  Asha  ', phone: '+91 98765-43210' })

    const card = await screen.findByRole('region', { name: 'Calling Asha' })
    expect(within(card).getByText('Mobile ending 3210')).toBeInTheDocument()
    expect(await within(card).findByText('Ringing')).toBeInTheDocument()
    expect(within(card).getByText(/appears here once the call is answered/)).toBeInTheDocument()
    expect(sent).toHaveLength(1)
    expect(sent[0]!.body).toEqual({ customer_name: 'Asha', phone: '+919876543210', consent: true })
    expect(sent[0]!.key).toMatch(/^[0-9a-f-]{36}$/)
    expect(screen.queryByRole('button', { name: 'Call now' })).not.toBeInTheDocument()
  })

  it('checks the name, the number and the consent before sending', async () => {
    const user = userEvent.setup()
    const sent = setUp()
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user, { name: '', phone: '12345', consent: false })
    expect(await screen.findByText("Enter the customer's name.")).toBeInTheDocument()
    expect(screen.getByText('Enter an Indian mobile number, e.g. 98765 43210.')).toBeInTheDocument()
    expect(screen.getByText('Confirm that the customer agreed to this call.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true')
    expect(sent).toEqual([])
  })

  it('a busy line says how long to wait and counts down', async () => {
    // The clock the countdown reads; time still passes on its own for everything else.
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setInterval', 'clearInterval', 'Date'] })
    const user = userEvent.setup()
    setUp(() =>
      apiError(
        409,
        'LINE_BUSY',
        'The line is busy with another call. Try again in a few minutes.',
        { retry_after_seconds: 125 },
      ),
    )
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user)
    expect(await screen.findByText('The line is busy')).toBeInTheDocument()
    expect(screen.getByText('You can try again in 2 min 5 s.')).toBeInTheDocument()
    await act(async () => {
      vi.advanceTimersByTime(126_000)
    })
    expect(screen.getByText('You can try again now.')).toBeInTheDocument()
  })

  it.each([
    ['OUTSIDE_WINDOW', 'Calls can be made between 10:00 and 19:00 only.', 'Outside calling hours'],
    [
      'DAILY_CAP_REACHED',
      "Your business has made all of today's calls. Try again tomorrow.",
      "Today's calls are used up",
    ],
    [
      'NUMBER_OPTED_OUT',
      'This customer asked not to be called again.',
      'This customer does not want calls',
    ],
    [
      'BUSINESS_NOT_ACTIVE',
      'Your business is not active for calls. Ask your Savioo contact.',
      'Your business is not active for calls',
    ],
    ['CALLING_OFF', 'Calling is switched off right now. Try again later.', 'Calling is paused'],
    [
      'SPEND_CAP_REACHED',
      "Your business has reached this month's spending limit (₹500 of ₹500). Calls start " +
        'again next month, or ask your Savioo contact to raise the limit.',
      "This month's spending limit is reached",
    ],
    [
      'CALL_FAILED',
      'The phone network could not place the call. Try again in a minute.',
      'The call could not be placed',
    ],
  ])('%s is explained', async (code, message, title) => {
    const user = userEvent.setup()
    setUp(() => apiError(code === 'DAILY_CAP_REACHED' ? 429 : 409, code, message))
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user)
    expect(await screen.findByText(title)).toBeInTheDocument()
    // The words stay: the owner may want to try again once it is possible.
    expect(screen.getByLabelText("Customer's name")).toHaveValue('Asha')
    expect(screen.getByRole('button', { name: 'Call now' })).toBeEnabled()
  })

  it('retrying the same number reuses the key; another number gets a new one', async () => {
    const user = userEvent.setup()
    const sent = setUp(() => apiError(409, 'LINE_BUSY', 'Busy.', { retry_after_seconds: 60 }))
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user)
    await screen.findByText('The line is busy')
    await user.click(screen.getByRole('button', { name: 'Call now' }))
    await user.clear(screen.getByLabelText('Mobile number'))
    await user.type(screen.getByLabelText('Mobile number'), '91234 56789')
    await user.click(screen.getByRole('button', { name: 'Call now' }))
    await vi.waitFor(() => expect(sent).toHaveLength(3))
    expect(sent[1]!.key).toBe(sent[0]!.key)
    expect(sent[2]!.key).not.toBe(sent[0]!.key)
  })

  it('a field the server refuses is shown on that field', async () => {
    const user = userEvent.setup()
    setUp(() =>
      apiError(422, 'VALIDATION_FAILED', "Enter the customer's name.", {
        fields: { customer_name: "Enter the customer's name." },
      }),
    )
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user, { name: '###' })
    expect(await screen.findByText("Enter the customer's name.")).toBeInTheDocument()
    expect(screen.getByLabelText("Customer's name")).toHaveFocus()
  })

  it('a call that is already going on (started elsewhere) is shown', async () => {
    const user = userEvent.setup()
    callGoes([LIVE])
    setUp(() => {
      return apiError(409, 'CALL_ALREADY_ACTIVE', 'Your business already has a call going on.', {
        call_id: 'call_01',
      })
    })
    renderOwnerApp('/')
    await screen.findByLabelText("Customer's name")
    await fillAndSubmit(user)
    expect(await screen.findByRole('region', { name: 'Calling Asha' })).toBeInTheDocument()
  })
})

describe('the live call', () => {
  it('comes back after a refresh', async () => {
    setUp()
    const talking: OwnerCall = { ...LIVE, status: 'talking', answered_at: '2026-12-13T05:00:03Z' }
    server.use(http.get(apiUrl('/calls/active'), () => HttpResponse.json({ call: talking })))
    callGoes([talking], [1])
    renderOwnerApp('/')
    const card = await screen.findByRole('region', { name: 'Calling Asha' })
    expect(await within(card).findByText('Talking')).toBeInTheDocument()
    expect(await within(card).findByText('Namaste Asha.')).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('follows the call to its end, with what was said, then offers another', async () => {
    const user = userEvent.setup()
    setUp()
    server.use(http.get(apiUrl('/calls/active'), () => HttpResponse.json({ call: LIVE })))
    const talking: OwnerCall = { ...LIVE, status: 'talking', answered_at: '2026-12-13T05:00:03Z' }
    callGoes([LIVE, talking, talking, ENDED], [0, 1, 2, 2])
    renderOwnerApp('/')
    expect(await screen.findByRole('region', { name: 'Calling Asha' })).toBeInTheDocument()
    const ended = await screen.findByRole('region', { name: 'Call with Asha ended' })
    expect(within(ended).getByText('Answered')).toBeInTheDocument()
    expect(within(ended).getByText('Talked for 9 s.')).toBeInTheDocument()
    const log = within(ended).getByRole('log', { name: 'Transcript' })
    expect(
      within(log)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['AgentNamaste Asha.', 'AshaHaan, boliye.'])
    expect(within(ended).getByRole('link', { name: 'See all calls' })).toHaveAttribute(
      'href',
      '/history', // under /app in the browser (the router's basename)
    )
    await expectNoA11yViolations(document.body)

    await user.click(within(ended).getByRole('button', { name: 'Call someone else' }))
    expect(await screen.findByLabelText("Customer's name")).toHaveValue('')
  })

  it('when the call cannot be looked up, says so with a retry', async () => {
    setUp()
    server.use(
      http.get(apiUrl('/calls/active'), () =>
        apiError(503, 'INTERNAL', 'Something went wrong on our side.'),
      ),
    )
    renderOwnerApp('/')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
