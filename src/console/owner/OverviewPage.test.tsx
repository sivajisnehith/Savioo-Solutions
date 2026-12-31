// The owner's home: calling, credits, the month and the latest calls on one page.
import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { OwnerCall } from '../api/types'
import { billingSummary, ownerMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { findHeading, renderOwnerApp } from '../test/render-app'

const CALL: OwnerCall = {
  call_id: 'call_01',
  status: 'ended',
  outcome: 'answered',
  source: 'owner',
  customer_name: 'Lakshmi',
  phone_masked: '*********3210',
  created_at: '2026-12-13T05:01:00Z',
  answered_at: '2026-12-13T05:01:05Z',
  ended_at: '2026-12-13T05:03:10Z',
  duration_seconds: 125,
  charge_paise: 3000,
  summary: null,
  poll_after_ms: null,
}

beforeEach(() => {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.get(apiUrl('/calls/active'), () => HttpResponse.json({ call: null })),
    http.get(apiUrl('/call-requests'), () => HttpResponse.json({ items: [] })),
  )
})

describe('overview', () => {
  it('shows calling, credits, the month and the latest calls together', async () => {
    let limit: string | null = null
    server.use(
      http.get(apiUrl('/calls'), ({ request }) => {
        limit = new URL(request.url).searchParams.get('limit')
        return HttpResponse.json({ items: [CALL], next_cursor: null })
      }),
    )
    renderOwnerApp('/')
    await findHeading('Overview')
    const form = await screen.findByRole('region', { name: 'Call a customer' })
    expect(within(form).getByRole('button', { name: 'Call now' })).toBeInTheDocument()
    const credits = await screen.findByRole('region', { name: 'Credits left' })
    expect(credits).toHaveTextContent('₹440')
    const recent = screen.getByRole('region', { name: 'Recent calls' })
    const row = await within(recent).findByRole('link', { name: /Lakshmi/ })
    expect(row).toHaveAttribute('href', '/history/call_01')
    expect(row).toHaveTextContent('Answered')
    expect(row).toHaveTextContent('2:05')
    expect(limit).toBe('5')
    expect(within(recent).getByRole('link', { name: 'See all calls' })).toBeInTheDocument()
    expect(await screen.findByText('Calls charged')).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('still calls customers when the figures and the list cannot be loaded', async () => {
    server.use(
      http.get(apiUrl('/calls'), () => apiError(500, 'INTERNAL', 'Broken.')),
      http.get(apiUrl('/billing/summary'), () => apiError(500, 'INTERNAL', 'Broken.')),
    )
    renderOwnerApp('/')
    expect(await screen.findByText('Recent calls could not be loaded')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Call now' })).toBeInTheDocument()
  })

  it('says what will be listed before the first call', async () => {
    renderOwnerApp('/')
    expect(await screen.findByText(/^No calls yet/)).toBeInTheDocument()
  })

  it('buys credits without leaving the page', async () => {
    const user = userEvent.setup()
    server.use(
      http.get(apiUrl('/me'), () =>
        HttpResponse.json({ ...ownerMe, permissions: ['billing:recharge'] }),
      ),
      http.get(apiUrl('/billing/summary'), () =>
        HttpResponse.json({ ...billingSummary, balance_paise: 500 }),
      ),
    )
    renderOwnerApp('/')
    expect(await screen.findByText('Not enough credits to start a call.')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Recharge' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
})
