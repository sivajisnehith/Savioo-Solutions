// Uploading a list and calling it, against a pretend server.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Campaign, CampaignCall, ContactListDetail } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { ownerMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderOwnerApp } from '../../test/render-app'

const list: ContactListDetail = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Diwali',
  contact_count: 2,
  invalid_count: 1,
  repeated_count: 0,
  opted_out_count: 0,
  created_at: '2026-12-31T05:00:00Z',
  left_out: [{ row: 4, reason: 'invalid_phone' }],
}

const campaign: Campaign = {
  id: '22222222-2222-4222-8222-222222222222',
  list_id: list.id,
  name: 'Diwali',
  status: 'running',
  held_back: null,
  contact_count: 2,
  waiting: 1,
  calling: 0,
  reached: 1,
  not_reached: 0,
  left_out: 0,
  not_called: 0,
  created_at: '2026-12-31T05:10:00Z',
  expires_at: '2027-01-07T05:10:00Z',
  ended_at: null,
  poll_after_ms: 5000,
}

const asha: CampaignCall = {
  id: '33333333-3333-4333-8333-333333333333',
  customer_name: 'Asha',
  phone_masked: '*********3210',
  status: 'reached',
  attempts: 1,
  next_attempt_at: null,
  call_id: 'call-1',
  outcome: 'answered',
}
const ravi: CampaignCall = {
  ...asha,
  id: '44444444-4444-4444-8444-444444444444',
  customer_name: 'Ravi',
  status: 'waiting',
  call_id: 'call-2',
  outcome: 'busy',
  next_attempt_at: '2026-12-31T06:20:00Z',
}

beforeEach(() => {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.get(apiUrl('/contact-lists'), () => HttpResponse.json({ enabled: true, items: [list] })),
    http.get(apiUrl('/contact-lists/:id'), () => HttpResponse.json(list)),
    http.get(apiUrl('/contact-lists/:id/estimate'), () =>
      HttpResponse.json({
        contacts: 2,
        calls_per_day: 30,
        days: 1,
        all_in_time: true,
        highest_cost_paise: 10_000,
      }),
    ),
    http.get(apiUrl('/campaigns'), () => HttpResponse.json({ items: [campaign] })),
    http.get(apiUrl('/campaigns/:id'), () => HttpResponse.json(campaign)),
    http.get(apiUrl('/campaigns/:id/calls'), () =>
      HttpResponse.json({ items: [asha, ravi], next_after: null }),
    ),
  )
})
afterEach(() => window.history.replaceState(null, '', '/'))

const file = (text: string, name = 'Diwali.csv') => new File([text], name, { type: 'text/csv' })

describe('the lists page', () => {
  it('shows what is being called and the uploaded lists', async () => {
    renderOwnerApp('/lists')
    await findHeading('Lists')
    const calling = await screen.findByRole('region', { name: 'Calling' })
    expect(within(calling).getByRole('link')).toHaveTextContent('1 of 2 customers done, 1 reached')
    expect(screen.getByRole('link', { name: 'Upload a list' })).toBeVisible()
    await expectNoA11yViolations(document.body)
  })

  it.each([
    ['staff have not switched it on', () => HttpResponse.json({ enabled: false, items: [] })],
    ['the server is older', () => apiError(404, 'NOT_FOUND', 'Not found.')],
  ])('says so when %s', async (_why, answer) => {
    server.use(
      http.get(apiUrl('/contact-lists'), answer),
      http.get(apiUrl('/campaigns'), () => HttpResponse.json({ items: [] })),
    )
    renderOwnerApp('/lists')
    expect(await screen.findByText(/not switched on yet/)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Upload a list' })).toBeNull()
  })
})

describe('uploading', () => {
  it('sends the chosen columns once checked, and opens the list', async () => {
    const user = userEvent.setup()
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/contact-lists'), async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(list, { status: 201 })
      }),
    )
    const { router } = renderOwnerApp('/lists/new')
    await findHeading('Upload a list')
    await user.upload(
      screen.getByLabelText('CSV file'),
      file('Name,City,Mobile\nAsha,Guntur,98765 43210\nRavi,Tenali,9123456780\nNo,X,9.19E+11'),
    )

    expect(await screen.findByText('2 customers can be called.')).toBeVisible()
    expect(screen.getByLabelText('Column with mobile numbers')).toHaveDisplayValue('Mobile')
    expect(screen.getByLabelText('Column with names')).toHaveDisplayValue('Name')
    expect(screen.getByText(/Left out: row 4/)).toBeVisible()
    expect(screen.getByText(/Excel shortened 1 number/)).toBeVisible()
    await expectNoA11yViolations(document.body)
    await user.click(screen.getByRole('button', { name: 'Save 2 customers' }))

    await waitFor(() => expect(currentPath(router)).toBe(`/lists/${list.id}`))
    expect(sent).toEqual([
      {
        name: 'Diwali',
        rows: [
          { row: 2, name: 'Asha', phone: '98765 43210' },
          { row: 3, name: 'Ravi', phone: '9123456780' },
          { row: 4, name: 'No', phone: '9.19E+11' },
        ],
      },
    ])
  })

  it('does not send a file without any mobile number', async () => {
    const user = userEvent.setup()
    renderOwnerApp('/lists/new')
    await findHeading('Upload a list')
    await user.upload(screen.getByLabelText('CSV file'), file('Name,City\nAsha,Guntur'))
    await user.click(await screen.findByRole('button', { name: 'Save the list' }))
    expect(screen.getByText('Choose the column with the mobile numbers.')).toBeVisible()
  })

  it('explains a file it cannot read', async () => {
    const user = userEvent.setup({ applyAccept: false })
    renderOwnerApp('/lists/new')
    await findHeading('Upload a list')
    await user.upload(screen.getByLabelText('CSV file'), file('x', 'list.xlsx'))
    expect(await screen.findByText(/save it as CSV/)).toBeVisible()
  })
})

describe('calling a list', () => {
  it('shows the cost, needs the consent, and starts once', async () => {
    const user = userEvent.setup()
    const keys: (string | null)[] = []
    server.use(
      http.post(apiUrl('/campaigns'), async ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'))
        expect(await request.json()).toEqual({ list_id: list.id, consent: true })
        return keys.length === 1
          ? apiError(409, 'NOT_READY', 'Your agent is not set up for calls yet.')
          : HttpResponse.json(campaign, { status: 201 })
      }),
    )
    const { router } = renderOwnerApp(`/lists/${list.id}`)
    await findHeading('Diwali')
    expect(await screen.findByText('₹100')).toBeVisible()
    expect(screen.getByText('Row 4: not an Indian mobile number')).toBeVisible()
    await expectNoA11yViolations(document.body)

    const go = screen.getByRole('button', { name: 'Call 2 customers' })
    await user.click(go)
    expect(screen.getByText(/Confirm that these customers agreed/)).toBeVisible()
    expect(keys).toEqual([])

    await user.click(screen.getByRole('checkbox', { name: /agreed to get a call/ }))
    await user.click(go)
    expect(await screen.findByText(/not set up for calls yet/)).toBeVisible()
    await user.click(go)
    await waitFor(() => expect(currentPath(router)).toBe(`/lists/calling/${campaign.id}`))
    expect(keys[0]).toBe(keys[1])
  })

  it('warns when the list is too long for seven days', async () => {
    server.use(
      http.get(apiUrl('/contact-lists/:id/estimate'), () =>
        HttpResponse.json({
          contacts: 900,
          calls_per_day: 30,
          days: 30,
          all_in_time: false,
          highest_cost_paise: null,
        }),
      ),
    )
    renderOwnerApp(`/lists/${list.id}`)
    expect(await screen.findByText('Not everybody will be called')).toBeVisible()
    expect(screen.getByText('About 30 days')).toBeVisible()
  })

  it('deletes a list only after a confirmation', async () => {
    const user = userEvent.setup()
    let deleted = 0
    server.use(
      http.delete(apiUrl('/contact-lists/:id'), () => {
        deleted += 1
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { router } = renderOwnerApp(`/lists/${list.id}`)
    await user.click(await screen.findByRole('button', { name: 'Delete list' }))
    expect(deleted).toBe(0)
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete list' }))
    await waitFor(() => expect(currentPath(router)).toBe('/lists'))
    expect(deleted).toBe(1)
  })
})

describe('a list being called', () => {
  it('shows progress and how each customer went', async () => {
    renderOwnerApp(`/lists/calling/${campaign.id}`)
    await findHeading('Diwali')
    expect(screen.getByText('1 of 2 customers done')).toBeVisible()
    const customers = screen.getByRole('region', { name: 'Customers' })
    expect(await within(customers).findByText('Reached')).toBeVisible()
    expect(within(customers).getByText(/Their line was busy\. Again from/)).toBeVisible()
    expect(within(customers).getByRole('link', { name: 'Open the call with Asha' })).toBeVisible()
    await expectNoA11yViolations(document.body)
  })

  it('pauses, and stops only after a confirmation', async () => {
    const user = userEvent.setup()
    let now = campaign
    const actions: string[] = []
    server.use(
      http.get(apiUrl('/campaigns/:id'), () => HttpResponse.json(now)),
      http.post(apiUrl('/campaigns/:id/:action'), ({ params }) => {
        actions.push(String(params.action))
        now =
          params.action === 'pause'
            ? { ...campaign, status: 'paused' }
            : { ...campaign, status: 'cancelled', waiting: 0, not_called: 1, poll_after_ms: null }
        return HttpResponse.json(now)
      }),
    )
    renderOwnerApp(`/lists/calling/${campaign.id}`)
    await user.click(await screen.findByRole('button', { name: 'Pause' }))
    expect(await screen.findByRole('button', { name: 'Resume' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Stop calling' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(actions).toEqual(['pause'])
    await user.click(within(dialog).getByRole('button', { name: 'Stop calling' }))
    expect(await screen.findByText('Cancelled')).toBeVisible()
    expect(actions).toEqual(['pause', 'cancel'])
    expect(screen.queryByRole('button', { name: 'Resume' })).toBeNull()
  })

  it('says why nobody is being called', async () => {
    server.use(
      http.get(apiUrl('/campaigns/:id'), () =>
        HttpResponse.json({ ...campaign, held_back: 'credits' }),
      ),
    )
    renderOwnerApp(`/lists/calling/${campaign.id}`)
    expect(await screen.findByText(/Not enough credits/)).toBeVisible()
  })
})
