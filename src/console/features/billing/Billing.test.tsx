// Staff billing screens (Phase 4 F): every business for a month, rate plans, and one
// business's ledger with corrections, against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AdminLedgerLine, BillingSummary, Me, UsageLine } from '../../api/types'
import { currentMonth, shiftMonth } from '../../lib/billing'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, staffMe, standardPlan } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const billingAdmin: Me = {
  ...staffMe,
  permissions: [...staffMe.permissions, 'admin:billing:write'],
}

function signedInAs(me: Me) {
  server.use(http.get(apiUrl('/me'), () => HttpResponse.json(me)))
}

function serveMonth() {
  const months: string[] = []
  server.use(
    http.get(apiUrl('/admin/billing'), ({ request }) => {
      const month = new URL(request.url).searchParams.get('month') ?? ''
      months.push(month)
      return HttpResponse.json({
        month,
        items: [
          {
            business_id: ID,
            display_name: 'Example Kirana',
            status: 'active',
            calls_charged: 3,
            billable_seconds: 290,
            charged_paise: 6000,
            balance_paise: 44_000,
          },
          {
            business_id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
            display_name: 'Pronto',
            status: 'active',
            calls_charged: 0,
            billable_seconds: 0,
            charged_paise: 0,
            balance_paise: -2000,
          },
        ],
        total_charged_paise: 6000,
      })
    }),
  )
  return months
}

describe('the billing page', () => {
  it('lists every business for the month, with a total and a CSV of it', async () => {
    signedInAs(staffMe)
    serveMonth()
    renderApp('/billing')
    await findHeading('Billing')
    const table = await screen.findByRole('table', { name: 'Billing for each business' })
    const rows = within(table).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('Example Kirana')
    expect(rows[1]).toHaveTextContent('4 min 50 s')
    expect(rows[1]).toHaveTextContent('₹60')
    expect(rows[1]).toHaveTextContent('₹440')
    expect(rows[2]).toHaveTextContent('-₹20')
    expect(rows[3]).toHaveTextContent('Total')
    expect(within(rows[1]!).getByRole('link', { name: 'Example Kirana' })).toHaveAttribute(
      'href',
      `/businesses/${ID}/billing?month=${currentMonth()}`,
    )
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute(
      'href',
      `/api/v1/admin/billing.csv?month=${currentMonth()}`,
    )
    await expectNoA11yViolations(document.body)
  })

  it('steps to an earlier month, kept in the address', async () => {
    const user = userEvent.setup()
    signedInAs(staffMe)
    const months = serveMonth()
    const { router } = renderApp('/billing')
    await screen.findByRole('table', { name: 'Billing for each business' })
    await user.click(screen.getByRole('button', { name: 'Earlier month' }))
    const earlier = shiftMonth(currentMonth(), -1)
    await waitFor(() => expect(months).toContain(earlier))
    expect(currentPath(router)).toBe(`/billing?month=${earlier}`)
    expect(screen.getByRole('link', { name: 'Download CSV' })).toHaveAttribute(
      'href',
      `/api/v1/admin/billing.csv?month=${earlier}`,
    )
  })

  it('shows the rate plans; only billing staff may add one', async () => {
    signedInAs(staffMe)
    serveMonth()
    renderApp('/billing')
    const plans = await screen.findByRole('table', { name: 'Rate plans on offer' })
    expect(within(plans).getByText('₹10 per started minute')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New rate plan' })).not.toBeInTheDocument()
  })

  it('creates a rate plan', async () => {
    const user = userEvent.setup()
    signedInAs(billingAdmin)
    serveMonth()
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/admin/rate-plans'), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          { ...standardPlan, id: 'new', name: 'Festive', rate_paise_per_minute: 450 },
          { status: 201 },
        )
      }),
    )
    renderApp('/billing')
    await user.click(await screen.findByRole('button', { name: 'New rate plan' }))
    const dialog = await screen.findByRole('dialog', { name: 'New rate plan' })
    await user.click(within(dialog).getByRole('button', { name: 'Create plan' }))
    expect(
      within(dialog).getByText('Give the plan a name of at least 2 characters.'),
    ).toBeInTheDocument()
    expect(bodies).toEqual([])

    await user.type(within(dialog).getByLabelText('Name'), 'Festive')
    const price = within(dialog).getByLabelText('Price per minute (₹)')
    await user.clear(price)
    await user.type(price, '4.50')
    await user.selectOptions(within(dialog).getByLabelText('Charged'), 'Per second')
    await expectNoA11yViolations(dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Create plan' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(bodies).toEqual([{ name: 'Festive', rate_paise_per_minute: 450, pulse_seconds: 1 }])
    expect(await screen.findByText('Rate plan "Festive" is ready')).toBeInTheDocument()
  })

  it('a name taken by other terms is said at the name', async () => {
    const user = userEvent.setup()
    signedInAs(billingAdmin)
    serveMonth()
    server.use(
      http.post(apiUrl('/admin/rate-plans'), () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_FAILED',
              message: 'A rate plan with this name has other terms.',
              details: { fields: { name: 'A plan with this name already exists.' } },
              request_id: 'req-test-0002',
            },
          },
          { status: 409 },
        ),
      ),
    )
    renderApp('/billing')
    await user.click(await screen.findByRole('button', { name: 'New rate plan' }))
    const dialog = await screen.findByRole('dialog', { name: 'New rate plan' })
    await user.type(within(dialog).getByLabelText('Name'), 'Standard')
    await user.click(within(dialog).getByRole('button', { name: 'Create plan' }))
    expect(await within(dialog).findByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })
})

// --- one business ------------------------------------------------------------------------

function summary(extra: Partial<BillingSummary> = {}): BillingSummary {
  return {
    month: currentMonth(),
    timezone: 'Asia/Kolkata',
    starts_at: '2026-11-30T18:30:00Z',
    ends_at: '2026-12-31T18:30:00Z',
    calls_charged: 1,
    billable_seconds: 125,
    charged_paise: 3000,
    adjustments_paise: 50_000,
    recharged_paise: 0,
    spent_paise: 3000,
    balance_paise: 47_000,
    spend_cap_paise: 100_000,
    rate_plan: standardPlan,
    ...extra,
  }
}

const ledger: AdminLedgerLine[] = [
  {
    id: 'l2',
    entry_type: 'usage',
    amount_paise: -3000,
    balance_after_paise: 47_000,
    created_at: '2026-12-13T05:03:10Z',
    call_id: 'call_1',
    note: null,
    created_by: null,
  },
  {
    id: 'l1',
    entry_type: 'adjustment',
    amount_paise: 50_000,
    balance_after_paise: 50_000,
    created_at: '2026-12-12T05:00:00Z',
    call_id: null,
    note: 'Welcome credit',
    created_by: staffMe.user.id,
  },
]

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

function serveBusinessBilling() {
  server.use(
    http.get(apiUrl('/admin/businesses/:id/billing/summary'), () => HttpResponse.json(summary())),
    http.get(apiUrl('/admin/businesses/:id/billing/ledger'), () =>
      HttpResponse.json({ items: ledger, next_cursor: null }),
    ),
    http.get(apiUrl('/admin/businesses/:id/billing/usage'), () =>
      HttpResponse.json({ items: [usage], next_cursor: null }),
    ),
  )
}

describe("a business's billing", () => {
  it('shows the month, every ledger entry with who wrote it, and the charged calls', async () => {
    signedInAs(staffMe)
    serveBusinessBilling()
    renderApp(`/businesses/${ID}/billing`)
    expect((await screen.findByText('Credits left now')).nextSibling).toHaveTextContent('₹470')
    expect(screen.getByText('₹30 / ₹1,000')).toBeInTheDocument()
    expect(screen.getByText('Plan: Standard, ₹10 per started minute.')).toBeInTheDocument()

    const entries = within(
      await screen.findByRole('table', { name: 'Ledger entries, newest first' }),
    ).getAllByRole('row')
    expect(entries[1]).toHaveTextContent('Call')
    expect(entries[1]).toHaveTextContent('call_1')
    expect(entries[1]).toHaveTextContent('System')
    expect(entries[1]).toHaveTextContent('-₹30')
    expect(entries[2]).toHaveTextContent('Correction')
    expect(entries[2]).toHaveTextContent('Welcome credit')
    expect(entries[2]).toHaveTextContent('Staff')
    expect(entries[2]).toHaveTextContent('+₹500')

    const calls = within(
      await screen.findByRole('table', { name: 'Charged calls, newest first' }),
    ).getAllByRole('row')
    expect(calls[1]).toHaveTextContent('Lakshmi')
    expect(calls[1]).toHaveTextContent('2:05')
    expect(calls[1]).toHaveTextContent('measured by us')
    expect(screen.queryByRole('button', { name: 'Correct balance' })).not.toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('says when a business has no rate plan', async () => {
    signedInAs(staffMe)
    serveBusinessBilling()
    server.use(
      http.get(apiUrl('/admin/businesses/:id/billing/summary'), () =>
        HttpResponse.json(summary({ rate_plan: null })),
      ),
    )
    renderApp(`/businesses/${ID}/billing`)
    expect(await screen.findByText('No rate plan')).toBeInTheDocument()
  })

  it('billing staff correct the balance once, with a note the owner sees', async () => {
    const user = userEvent.setup()
    signedInAs(billingAdmin)
    serveBusinessBilling()
    const seen: { body: unknown; key: string | null }[] = []
    let fail = true
    server.use(
      http.post(apiUrl('/admin/businesses/:id/billing/adjustments'), async ({ request }) => {
        seen.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') })
        if (fail) {
          fail = false
          return apiError(503, 'INTERNAL', 'The server could not save this. Try again.')
        }
        return HttpResponse.json(
          { ...ledger[1], id: 'l3', amount_paise: 25_050, balance_after_paise: 72_050 },
          { status: 201 },
        )
      }),
    )
    renderApp(`/businesses/${ID}/billing`)
    await user.click(await screen.findByRole('button', { name: 'Correct balance' }))
    const dialog = await screen.findByRole('dialog', { name: "Correct Example Kirana's balance" })

    await user.click(within(dialog).getByRole('button', { name: 'Add credit' }))
    expect(within(dialog).getByText('Enter an amount from ₹0.01 to ₹1,00,000.')).toBeInTheDocument()
    expect(
      within(dialog).getByText('Say why, in a few words the owner will understand.'),
    ).toBeInTheDocument()
    expect(seen).toEqual([])

    await user.type(within(dialog).getByLabelText('Amount (₹)'), '250.50')
    await user.type(
      within(dialog).getByLabelText('Note for the owner'),
      'Refund for a dropped call',
    )
    await expectNoA11yViolations(dialog)
    const save = within(dialog).getByRole('button', { name: 'Add ₹250.50 credit' })
    await user.click(save)
    expect(
      await within(dialog).findByText('The server could not save this. Try again.'),
    ).toBeInTheDocument()

    await user.click(save)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(seen).toHaveLength(2)
    expect(seen[0]!.body).toEqual({
      direction: 'credit',
      amount_paise: 25_050,
      note: 'Refund for a dropped call',
    })
    expect(seen[1]!.key).toBe(seen[0]!.key) // the retry is the same correction
    expect(await screen.findByText('₹250.50 credited to Example Kirana')).toBeInTheDocument()
  })

  it('a charge says so on its button', async () => {
    const user = userEvent.setup()
    signedInAs(billingAdmin)
    serveBusinessBilling()
    renderApp(`/businesses/${ID}/billing`)
    await user.click(await screen.findByRole('button', { name: 'Correct balance' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByLabelText('Charge'))
    await user.type(within(dialog).getByLabelText('Amount (₹)'), '30')
    expect(within(dialog).getByRole('button', { name: 'Charge ₹30' })).toBeInTheDocument()
  })

  it('has a Billing tab', async () => {
    signedInAs(staffMe)
    serveBusinessBilling()
    renderApp(`/businesses/${ID}`)
    const tabs = await screen.findByRole('navigation', { name: 'Business sections' })
    expect(within(tabs).getByRole('link', { name: 'Billing' })).toHaveAttribute(
      'href',
      `/businesses/${ID}/billing`,
    )
  })
})
