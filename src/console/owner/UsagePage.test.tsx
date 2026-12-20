// The owner's Usage page: credits, a month's charges, and buying credits (Phase 4 F).
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BillingSummary, LedgerLine, Recharge, UsageLine } from '../api/types'
import { currentMonth, shiftMonth } from '../lib/billing'
import { ownerMe, standardPlan } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { currentPath, findHeading, renderOwnerApp } from '../test/render-app'
import { leaveFor } from './billing/leave-for'

afterEach(() => {
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
})

const RECHARGE_ID = '0b1c2d3e-4f50-4a61-8b72-c3d4e5f60718'

function summary(extra: Partial<BillingSummary> = {}): BillingSummary {
  return {
    month: currentMonth(),
    timezone: 'Asia/Kolkata',
    starts_at: '2026-11-30T18:30:00Z',
    ends_at: '2026-12-31T18:30:00Z',
    calls_charged: 2,
    billable_seconds: 290,
    charged_paise: 6000,
    adjustments_paise: 0,
    recharged_paise: 50_000,
    spent_paise: 6000,
    balance_paise: 44_000,
    spend_cap_paise: null,
    rate_plan: standardPlan,
    ...extra,
  }
}

const usage: UsageLine = {
  call_id: 'call_1',
  answered_at: '2026-12-13T05:01:05Z',
  billable_seconds: 125,
  duration_source: 'measured',
  pulses: 3,
  rate_paise_per_minute: 1000,
  amount_paise: 3000,
  customer_name: 'Lakshmi',
  phone_masked: '*********1001',
  call_source: 'owner',
}

const ledger: LedgerLine[] = [
  {
    id: 'l2',
    entry_type: 'usage',
    amount_paise: -3000,
    balance_after_paise: 47_000,
    created_at: '2026-12-13T05:03:10Z',
    call_id: 'call_1',
    note: null,
  },
  {
    id: 'l1',
    entry_type: 'adjustment',
    amount_paise: 50_000,
    balance_after_paise: 50_000,
    created_at: '2026-12-12T05:00:00Z',
    call_id: null,
    note: 'Welcome credit',
  },
]

function recharge(extra: Partial<Recharge> = {}): Recharge {
  return {
    id: RECHARGE_ID,
    amount_paise: 50_000,
    status: 'created',
    payment_url: 'https://rzp.io/rzp/test-link',
    created_at: '2026-12-14T09:00:00Z',
    expires_at: '2026-12-14T10:00:00Z',
    paid_at: null,
    ...extra,
  }
}

type Setup = {
  balance?: number
  available?: boolean
  permissions?: string[]
  recharges?: Recharge[]
}

/** An owner who may recharge, and a business with the given balance. Returns the months
 * the page asked for. */
function setUp({
  balance = 44_000,
  available = true,
  permissions = ['billing:read', 'billing:recharge'],
  recharges = [],
}: Setup = {}) {
  const months: string[] = []
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json({ ...ownerMe, permissions })),
    http.get(apiUrl('/billing/summary'), ({ request }) => {
      const month = new URL(request.url).searchParams.get('month') ?? ''
      months.push(month)
      return HttpResponse.json(summary({ month, balance_paise: balance }))
    }),
    http.get(apiUrl('/billing/usage'), () =>
      HttpResponse.json({ items: [usage], next_cursor: null }),
    ),
    http.get(apiUrl('/billing/ledger'), () =>
      HttpResponse.json({ items: ledger, next_cursor: null }),
    ),
    http.get(apiUrl('/billing/recharges'), () =>
      HttpResponse.json({ items: recharges, available }),
    ),
  )
  return months
}

describe('usage and credits', () => {
  it('shows the credits left, the month and every change to the balance', async () => {
    setUp()
    renderOwnerApp('/usage')
    await findHeading('Usage and credits')

    expect(await screen.findByText('₹440')).toBeInTheDocument()
    expect(
      screen.getByText('Enough for about 44 minutes of calls at ₹10 per started minute.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recharge' })).toBeInTheDocument()

    const calls = await screen.findByRole('list', { name: 'Charged calls' })
    expect(within(calls).getByRole('link')).toHaveTextContent('Lakshmi')
    expect(within(calls).getByRole('link')).toHaveTextContent('2:05')
    expect(within(calls).getByRole('link')).toHaveTextContent('₹30')
    expect(within(calls).getByRole('link')).toHaveAttribute('href', '/history/call_1')

    const history = await screen.findByRole('list', { name: 'Credit history' })
    const [charge, credit] = within(history).getAllByRole('listitem')
    expect(charge).toHaveTextContent('Call')
    expect(charge).toHaveTextContent('-₹30')
    expect(charge).toHaveTextContent('Left: ₹470')
    expect(credit).toHaveTextContent('Credit from Savioo')
    expect(credit).toHaveTextContent('Welcome credit')
    expect(credit).toHaveTextContent('+₹500')

    expect(screen.getByText('Calls charged').nextSibling).toHaveTextContent('2')
    expect(screen.getByText('Spent').nextSibling).toHaveTextContent('₹60')
    await expectNoA11yViolations(document.body)
  })

  it('warns when the credits cannot pay for a call', async () => {
    setUp({ balance: 500 })
    renderOwnerApp('/usage')
    expect(await screen.findByText('Not enough credits to start a call.')).toBeInTheDocument()
    expect(
      screen.getByText(/A call needs at least ₹10\. Recharge to keep calling\./),
    ).toBeInTheDocument()
  })

  it('shows money owed as no credits, and says what is owed', async () => {
    setUp({ balance: -2000 })
    renderOwnerApp('/usage')
    expect(await screen.findByText('₹0')).toBeInTheDocument()
    expect(screen.getByText(/Your business owes ₹20/)).toBeInTheDocument()
  })

  it('without online payments, says who adds credits instead', async () => {
    setUp({ available: false })
    renderOwnerApp('/usage')
    expect(await screen.findByText(/Buying credits online is not open yet/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Recharge' })).not.toBeInTheDocument()
  })

  it('steps to earlier months, kept in the address', async () => {
    const user = userEvent.setup()
    const months = setUp()
    const { router } = renderOwnerApp('/usage')
    await screen.findByRole('list', { name: 'Charged calls' })
    expect(screen.queryByRole('button', { name: 'Later month' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Earlier month' }))

    const earlier = shiftMonth(currentMonth(), -1)
    await waitFor(() => expect(months).toContain(earlier))
    expect(currentPath(router)).toBe(`/usage?month=${earlier}`)
    await user.click(screen.getByRole('button', { name: 'Later month' }))
    expect(currentPath(router)).toBe('/usage')
  })
})

describe('buying credits', () => {
  it('sends the owner to Razorpay for the amount chosen, once', async () => {
    const user = userEvent.setup()
    setUp()
    const go = vi.spyOn(leaveFor, 'go').mockImplementation(() => {})
    const bodies: unknown[] = []
    const keys: (string | null)[] = []
    server.use(
      http.post(apiUrl('/billing/recharges'), async ({ request }) => {
        bodies.push(await request.json())
        keys.push(request.headers.get('Idempotency-Key'))
        return HttpResponse.json(recharge(), { status: 201 })
      }),
    )
    renderOwnerApp('/usage')
    await user.click(await screen.findByRole('button', { name: 'Recharge' }))
    const dialog = await screen.findByRole('dialog', { name: 'Recharge credits' })
    await user.click(within(dialog).getByRole('button', { name: '₹500' }))
    expect(within(dialog).getByRole('button', { name: '₹500' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expectNoA11yViolations(dialog)

    await user.click(within(dialog).getByRole('button', { name: 'Continue to payment' }))

    await waitFor(() => expect(go).toHaveBeenCalledWith('https://rzp.io/rzp/test-link'))
    expect(bodies).toEqual([{ amount_paise: 50_000 }])
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('checks the amount before asking the server', async () => {
    const user = userEvent.setup()
    setUp()
    let asked = false
    server.use(
      http.post(apiUrl('/billing/recharges'), () => {
        asked = true
        return HttpResponse.json(recharge(), { status: 201 })
      }),
    )
    renderOwnerApp('/usage')
    await user.click(await screen.findByRole('button', { name: 'Recharge' }))
    const amount = await screen.findByLabelText('Amount in rupees')
    await user.clear(amount)
    await user.type(amount, '50')
    await user.click(screen.getByRole('button', { name: 'Continue to payment' }))

    expect(await screen.findByText('Enter an amount from ₹100 to ₹50,000.')).toBeInTheDocument()
    expect(amount).toHaveAttribute('aria-invalid', 'true')
    expect(asked).toBe(false)
  })

  it('a refused recharge stays in the dialog, and trying again reuses the key', async () => {
    const user = userEvent.setup()
    setUp()
    const keys: (string | null)[] = []
    server.use(
      http.post(apiUrl('/billing/recharges'), ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'))
        return apiError(502, 'PAYMENT_FAILED', 'Razorpay did not answer. Nothing was charged.')
      }),
    )
    renderOwnerApp('/usage')
    await user.click(await screen.findByRole('button', { name: 'Recharge' }))
    const pay = await screen.findByRole('button', { name: 'Continue to payment' })
    await user.click(pay)
    expect(
      await screen.findByText('Razorpay did not answer. Nothing was charged.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Reference: req-test-0001')).toBeInTheDocument()

    await user.click(pay)
    await waitFor(() => expect(keys).toHaveLength(2))
    expect(keys[1]).toBe(keys[0])
  })

  it('back from Razorpay, waits for the payment and then shows the new balance', async () => {
    setUp({ balance: 44_000 })
    let polls = 0
    server.use(
      http.get(apiUrl(`/billing/recharges/${RECHARGE_ID}`), () => {
        polls += 1
        if (polls === 1) return HttpResponse.json(recharge())
        // Razorpay's confirmation has arrived: the balance has the credits.
        server.use(
          http.get(apiUrl('/billing/summary'), ({ request }) =>
            HttpResponse.json(
              summary({
                month: new URL(request.url).searchParams.get('month') ?? '',
                balance_paise: 94_000,
              }),
            ),
          ),
        )
        return HttpResponse.json(recharge({ status: 'paid', paid_at: '2026-12-14T09:01:00Z' }))
      }),
    )
    const { router } = renderOwnerApp(
      `/usage?recharge=${RECHARGE_ID}&razorpay_payment_link_status=paid`,
    )
    expect(
      await screen.findByText('Waiting for Razorpay to confirm your ₹500 payment…'),
    ).toBeInTheDocument()

    expect(
      await screen.findByText('₹500 added to your credits.', {}, { timeout: 6000 }),
    ).toBeInTheDocument()
    expect(await screen.findByText('₹940')).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(currentPath(router)).toBe('/usage')
  })

  it('back from Razorpay without paying, says nothing was charged', async () => {
    setUp()
    server.use(
      http.get(apiUrl(`/billing/recharges/${RECHARGE_ID}`), () =>
        HttpResponse.json(recharge({ status: 'expired', payment_url: null })),
      ),
    )
    renderOwnerApp(`/usage?recharge=${RECHARGE_ID}`)
    expect(await screen.findByText('The ₹500 recharge was not paid.')).toBeInTheDocument()
  })

  it('lists recent recharges, with a way to pay one still open', async () => {
    setUp({
      recharges: [recharge(), recharge({ id: 'r2', status: 'paid', payment_url: null })],
    })
    renderOwnerApp('/usage')
    const list = await screen.findByRole('list', { name: 'Recharges' })
    const [open, paid] = within(list).getAllByRole('listitem')
    expect(open).toHaveTextContent('Waiting for payment')
    expect(within(open!).getByRole('link', { name: 'Pay now' })).toHaveAttribute(
      'href',
      'https://rzp.io/rzp/test-link',
    )
    expect(paid).toHaveTextContent('Paid')
    expect(within(paid!).queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('navigation', () => {
  it('has a Usage section', async () => {
    setUp()
    renderOwnerApp('/')
    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Usage' })).toHaveAttribute('href', '/usage')
  })
})
