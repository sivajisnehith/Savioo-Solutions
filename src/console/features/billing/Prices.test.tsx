// Call prices, the profit estimate and provider costs, against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Me, PriceEffect, PriceList, Profit } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, staffMe, standardPlan } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { renderApp } from '../../test/render-app'
import { describeCost } from './cost-labels'
import { EMPTY_PRICE, fromIndiaTime, priceErrors } from './price-values'

const ID = draftBusiness.id
const billingAdmin: Me = {
  ...staffMe,
  permissions: [...staffMe.permissions, 'admin:billing:write'],
}

function serve(me: Me, prices: Partial<PriceList> = {}) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(me)),
    http.get(apiUrl('/admin/billing'), () =>
      HttpResponse.json({ month: '2026-12', items: [], total_charged_paise: 0 }),
    ),
    http.get(apiUrl('/admin/businesses/:id/rate-plan'), () => {
      const current = {
        id: 'a1',
        rate_plan: standardPlan,
        effective_from: '2026-12-01T05:00:00Z',
        effective_to: null,
        created_by: null,
      }
      return HttpResponse.json({ current, history: [current] })
    }),
    http.get(apiUrl('/admin/businesses/:id/prices'), () =>
      HttpResponse.json({
        rate_paise_per_minute: 1000,
        pulse_seconds: 60,
        source: 'plan',
        items: [],
        ...prices,
      }),
    ),
  )
}

function serveEffect(cost: number) {
  server.use(
    http.post(apiUrl('/admin/businesses/:id/prices/preview'), async ({ request }) => {
      const { rate_paise_per_minute: rate } = (await request.json()) as {
        rate_paise_per_minute: number | null
      }
      const income = (rate ?? 1000) * 2
      const effect: PriceEffect = {
        rate_paise_per_minute: rate ?? 1000,
        calls_measured: 12,
        average_seconds: 82,
        income_paise: income,
        cost_paise: cost,
        left_paise: income - cost,
        below_cost: income < cost,
        missing_costs: ['tts_1000_characters:sonic-3.6'],
      }
      return HttpResponse.json(effect)
    }),
  )
}

function recordPrices(first?: () => Response) {
  const seen: { body: Record<string, unknown>; key: string | null }[] = []
  server.use(
    http.post(apiUrl('/admin/businesses/:id/prices'), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      seen.push({ body, key: request.headers.get('Idempotency-Key') })
      if (first && seen.length === 1) return first()
      return HttpResponse.json({ id: 1, ...body }, { status: 201 })
    }),
  )
  return seen
}

async function openDialog() {
  const user = userEvent.setup()
  renderApp(`/businesses/${ID}/rate-plan`)
  await user.click(await screen.findByRole('button', { name: 'Change price' }))
  return { user, dialog: within(await screen.findByRole('dialog')) }
}

describe('the call price of a business', () => {
  it('shows what is paid now, why, and every price set for it', async () => {
    serve(staffMe, {
      rate_paise_per_minute: 850,
      source: 'business',
      items: [
        {
          id: 1,
          rate_paise_per_minute: 850,
          starts_at: '2026-12-20T05:00:00Z',
          ends_at: null,
          reason: 'Agreed for 2027',
          created_by: staffMe.user.id,
          created_at: '2026-12-20T05:00:00Z',
        },
      ],
    })
    renderApp(`/businesses/${ID}/rate-plan`)
    expect(await screen.findByText('₹8.50 per minute')).toBeInTheDocument()
    expect(screen.getByText(/set for this business only/)).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Agreed for 2027' })).toBeInTheDocument()
    // Support staff read prices but cannot change them.
    expect(screen.queryByRole('button', { name: 'Change price' })).not.toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('shows what a price leaves, then saves it once even after a lost answer', async () => {
    serve(billingAdmin)
    serveEffect(365)
    const seen = recordPrices(() => apiError(503, 'INTERNAL', 'Try again in a moment.'))
    const { user, dialog } = await openDialog()
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    expect(dialog.getByText('Enter a price from ₹0 to ₹1,000 per minute.')).toBeInTheDocument()
    expect(dialog.getByText('Say why, in a few words.')).toBeInTheDocument()
    expect(seen).toEqual([])

    await user.type(dialog.getByLabelText('Price per minute (₹)'), '8')
    expect(await dialog.findByText(/₹16 income − ₹3.65 cost = ₹12.35/)).toBeInTheDocument()
    expect(dialog.getByText(/no price is entered for voice \(sonic-3.6\)/)).toBeInTheDocument()
    await user.type(dialog.getByLabelText('Reason'), 'Agreed for 2027')
    await expectNoA11yViolations(screen.getByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    expect(await dialog.findByText('Try again in a moment.')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(seen).toHaveLength(2)
    expect(seen[1]!.key).toBe(seen[0]!.key)
    expect(seen[1]!.body).toEqual({
      rate_paise_per_minute: 800,
      reason: 'Agreed for 2027',
      starts_at: null,
      ends_at: null,
      accept_below_cost: false,
    })
  })

  it('asks before saving a loss, and again when the price changes', async () => {
    serve(billingAdmin)
    serveEffect(365)
    const seen = recordPrices()
    const { user, dialog } = await openDialog()
    const price = dialog.getByLabelText('Price per minute (₹)')
    await user.type(price, '1')
    await user.type(dialog.getByLabelText('Reason'), 'First month offer')
    expect(await dialog.findByText('An average call would lose money')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    expect(dialog.getByText('Confirm the loss, or raise the price.')).toBeInTheDocument()
    expect(seen).toEqual([])

    await user.click(dialog.getByLabelText(/Save it below cost/))
    await user.type(price, '.5')
    expect(await dialog.findByText(/₹3 income/)).toBeInTheDocument()
    expect(dialog.getByLabelText(/Save it below cost/)).not.toBeChecked()
    await user.click(dialog.getByLabelText(/Save it below cost/))
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toMatchObject({ rate_paise_per_minute: 150, accept_below_cost: true })
  })

  it('asks for the consent when only the server knows it is a loss', async () => {
    serve(billingAdmin)
    server.use(
      http.post(apiUrl('/admin/businesses/:id/prices/preview'), () =>
        apiError(503, 'INTERNAL', 'Not now.'),
      ),
    )
    const seen = recordPrices(() =>
      apiError(409, 'PRICE_BELOW_COST', 'This price is below what an average call costs us.'),
    )
    const { user, dialog } = await openDialog()
    await user.type(dialog.getByLabelText('Price per minute (₹)'), '1')
    await user.type(dialog.getByLabelText('Reason'), 'First month offer')
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await user.click(await dialog.findByLabelText(/Save it below cost/))
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await waitFor(() => expect(seen).toHaveLength(2))
    expect(seen[1]!.body).toMatchObject({ accept_below_cost: true })
  })

  it('goes back to the plan’s price', async () => {
    serve(billingAdmin, { source: 'business', rate_paise_per_minute: 800 })
    serveEffect(365)
    const seen = recordPrices()
    const { user, dialog } = await openDialog()
    await user.click(dialog.getByLabelText(/Use the rate plan’s price/))
    expect(dialog.queryByLabelText('Price per minute (₹)')).not.toBeInTheDocument()
    await user.type(dialog.getByLabelText('Reason'), 'Offer is over')
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toMatchObject({ rate_paise_per_minute: null })
  })
})

describe('price dates', () => {
  const now = new Date('2026-12-30T10:00:00Z')
  const typed = { ...EMPTY_PRICE, rate: '8', reason: 'Agreed' }

  it('reads what is typed as India time', () => {
    expect(fromIndiaTime('2027-01-01T00:00')).toBe('2026-12-31T18:30:00.000Z')
    expect(fromIndiaTime('')).toBeNull()
  })

  it('wants a start still to come and an end after it', () => {
    const later = { ...typed, later: true, offer: true }
    expect(priceErrors(typed, false, now)).toEqual({})
    expect(
      priceErrors({ ...later, starts: '2026-12-30T15:30', ends: '' }, false, now),
    ).toHaveProperty('starts')
    const good = { ...later, starts: '2027-01-01T00:00', ends: '2027-02-01T00:00' }
    expect(priceErrors(good, false, now)).toEqual({})
    expect(Object.keys(priceErrors({ ...good, ends: good.starts }, false, now))).toEqual(['ends'])
  })
})

const profit: Profit = {
  month: '2026-12',
  items: [
    {
      business_id: ID,
      display_name: 'Example Kirana',
      calls: 3,
      talk_seconds: 246,
      income_paise: 6000,
      phone_paise: 360,
      speech_paise: 627,
      ai_paise: 108,
      left_paise: 4905,
      missing_costs: ['tts_1000_characters:sonic-3.6'],
    },
  ],
  total_income_paise: 6000,
  total_cost_paise: 1095,
  total_left_paise: 4905,
}

describe('profit and provider costs', () => {
  it('shows what is left and names a cost nobody entered', async () => {
    serve(billingAdmin)
    server.use(http.get(apiUrl('/admin/profit'), () => HttpResponse.json(profit)))
    renderApp('/billing')
    const table = await screen.findByRole('table', { name: 'What is left for each business' })
    const rows = within(table).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('Example Kirana3₹60₹3.60₹6.27₹1.08₹49.05')
    expect(screen.getByText(/Enter what we pay for voice \(sonic-3.6\)/)).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('is not asked for, or shown, without the billing right', async () => {
    serve(staffMe)
    const asked: string[] = []
    server.use(
      http.get(apiUrl('/admin/profit'), () => {
        asked.push('profit')
        return HttpResponse.json(profit)
      }),
    )
    renderApp('/billing')
    await screen.findByRole('table', { name: 'Rate plans on offer' })
    expect(screen.queryByRole('heading', { name: /What is left/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Change price/ })).not.toBeInTheDocument()
    expect(asked).toEqual([])
  })

  it('adds a cost, with its model when it needs one', async () => {
    serve(billingAdmin)
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/admin/provider-costs'), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ id: 1 }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/billing')
    await user.click(await screen.findByRole('button', { name: 'Add a cost' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.queryByLabelText('Model')).not.toBeInTheDocument()
    await user.selectOptions(dialog.getByLabelText('Cost'), 'Voice, per 1,000 characters')
    await user.type(dialog.getByLabelText('Amount (₹)'), '3.5')
    await user.type(dialog.getByLabelText('Source'), 'Cartesia plan')
    await user.click(dialog.getByRole('button', { name: 'Add cost' }))
    expect(dialog.getByText('Name the model.')).toBeInTheDocument()
    expect(bodies).toEqual([])
    await user.type(dialog.getByLabelText('Model'), 'sonic-3.6')
    await expectNoA11yViolations(screen.getByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Add cost' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(bodies).toEqual([
      {
        item: 'tts_1000_characters',
        model: 'sonic-3.6',
        amount_paise: 350,
        starts_at: null,
        source: 'Cartesia plan',
      },
    ])
  })

  it('changes the price of a whole plan', async () => {
    serve(billingAdmin)
    const seen: unknown[] = []
    server.use(
      http.post(apiUrl('/admin/rate-plans/:id/prices/preview'), () =>
        apiError(503, 'INTERNAL', 'Not now.'),
      ),
      http.post(apiUrl('/admin/rate-plans/:id/prices'), async ({ request, params }) => {
        seen.push([params.id, await request.json()])
        return HttpResponse.json({ id: 2 }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/billing')
    await user.click(await screen.findByRole('button', { name: 'Change price of Standard' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.queryByLabelText(/Use the rate plan’s price/)).not.toBeInTheDocument()
    await user.type(dialog.getByLabelText('Price per minute (₹)'), '12')
    await user.type(dialog.getByLabelText('Reason'), 'New year price')
    await user.click(dialog.getByRole('button', { name: 'Save price' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]).toMatchObject([standardPlan.id, { rate_paise_per_minute: 1200 }])
  })

  it('names costs in words', () => {
    expect(describeCost('phone_minute')).toBe('phone')
    expect(describeCost('llm_input_million:qwen.qwen3-235b-a22b-2507-v1:0')).toBe(
      'AI input (qwen.qwen3-235b-a22b-2507-v1:0)',
    )
  })
})
