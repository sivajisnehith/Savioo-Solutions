// Onboarding screens (plan F-2, F-5): creating a business, its parts as a wizard, and
// the lifecycle actions, against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Business, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, owner, readiness, staffMe, standardPlan } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const admin: Me = {
  ...staffMe,
  permissions: [
    ...staffMe.permissions,
    'admin:business:write',
    'admin:business:approve',
    'admin:business:suspend',
    'admin:billing:write',
  ],
}

function signedInAs(me: Me) {
  server.use(http.get(apiUrl('/me'), () => HttpResponse.json(me)))
}

function serveBusiness(business: Business) {
  server.use(http.get(apiUrl('/admin/businesses/:id'), () => HttpResponse.json(business)))
}

type Seen = { body: unknown; headers: Headers }

/** Records each change request; answers with `reply` (or the default). */
function record(method: 'post' | 'patch' | 'put', path: string, reply: () => Response) {
  const seen: Seen[] = []
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      const text = await request.text()
      seen.push({ body: text ? JSON.parse(text) : undefined, headers: request.headers })
      return reply()
    }),
  )
  return seen
}

describe('new business', () => {
  it('creates a draft once, then continues with its agent', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses', () =>
      HttpResponse.json(draftBusiness, { status: 201 }),
    )
    const { router } = renderApp('/businesses/new')
    await findHeading('New business')
    await user.type(screen.getByLabelText('Business name'), '  Example Kirana ')
    await user.type(screen.getByLabelText(/Website/), 'https://kirana.example.in')
    await user.click(screen.getByRole('button', { name: 'Create and continue' }))
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/agent`))
    expect(seen).toHaveLength(1)
    expect(seen[0]!.body).toEqual({
      display_name: 'Example Kirana',
      legal_name: null,
      category: null,
      website_url: 'https://kirana.example.in',
    })
    expect(seen[0]!.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('says what to fix and sends nothing', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses', () => HttpResponse.json(draftBusiness))
    renderApp('/businesses/new')
    await findHeading('New business')
    await user.type(screen.getByLabelText(/Website/), 'kirana dot in')
    await user.click(screen.getByRole('button', { name: 'Create and continue' }))
    expect(
      await screen.findByText('Enter the name customers know the business by.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Business name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter a full address starting with https://')).toBeInTheDocument()
    expect(seen).toHaveLength(0)
  })

  it('is closed to staff who cannot create businesses', async () => {
    renderApp('/businesses/new')
    expect(
      await screen.findByText("You don't have access to creating businesses."),
    ).toBeInTheDocument()
  })
})

describe('business page', () => {
  it('shows name, code, status and the parts, with done marks while onboarding', async () => {
    renderApp(`/businesses/${ID}`)
    await findHeading('Example Kirana')
    await screen.findByText('Hint for agent_published.') // readiness has arrived
    expect(screen.getByText('BIZ-7K3QF9')).toBeInTheDocument()
    const tabs = screen.getByRole('navigation', { name: 'Business sections' })
    expect(within(tabs).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(tabs).getByRole('link', { name: 'Profile (done)' })).toBeInTheDocument()
    expect(within(tabs).getByRole('link', { name: 'Agent' })).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('lists what is missing with a link to each part', async () => {
    renderApp(`/businesses/${ID}`)
    expect(await screen.findByText('Hint for agent_published.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to agent' })).toHaveAttribute(
      'href',
      `/businesses/${ID}/agent`,
    )
    expect(screen.getByText('The owner is added')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Go to owner' })).not.toBeInTheDocument()
  })

  it('a business that does not exist says so', async () => {
    server.use(
      http.get(apiUrl('/admin/businesses/:id'), () =>
        apiError(404, 'NOT_FOUND', 'Business not found.'),
      ),
    )
    renderApp(`/businesses/${ID}`)
    expect(await screen.findByText('This business was not found.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to businesses' })).toBeInTheDocument()
  })

  it('shows why a business was sent back', async () => {
    serveBusiness({ ...draftBusiness, status_reason: 'Fix the greeting.' })
    renderApp(`/businesses/${ID}`)
    expect(await screen.findByText('Sent back from review')).toBeInTheDocument()
    expect(screen.getByText('Fix the greeting.')).toBeInTheDocument()
  })
})

describe('profile part', () => {
  it('sends only what changed, with the version it was editing, then continues', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('patch', '/admin/businesses/:id', () =>
      HttpResponse.json({ ...draftBusiness, category: 'Grocery' }),
    )
    const { router } = renderApp(`/businesses/${ID}/profile`)
    await user.type(await screen.findByLabelText(/Category/), 'Grocery')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/agent`))
    expect(seen[0]!.body).toEqual({ category: 'Grocery' })
    expect(seen[0]!.headers.get('If-Match')).toBe(`"${draftBusiness.updated_at}"`)
  })

  it('a stale write keeps the input and offers to reload', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    record('patch', '/admin/businesses/:id', () =>
      apiError(409, 'STALE_WRITE', 'Someone else saved first.'),
    )
    renderApp(`/businesses/${ID}/profile`)
    await user.type(await screen.findByLabelText(/Category/), 'Grocery')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(
      await screen.findByText('Someone changed this while you were editing.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/Category/)).toHaveValue('Grocery')
    serveBusiness({ ...draftBusiness, category: 'Pharmacy', updated_at: '2026-12-09T07:00:00Z' })
    await user.click(screen.getByRole('button', { name: 'Reload their changes' }))
    await waitFor(() => expect(screen.getByLabelText(/Category/)).toHaveValue('Pharmacy'))
  })

  it('after submission: locked fields say so, and a save stays on the page', async () => {
    signedInAs(admin)
    serveBusiness({ ...draftBusiness, status: 'active' })
    const user = userEvent.setup()
    record('patch', '/admin/businesses/:id', () =>
      HttpResponse.json({ ...draftBusiness, status: 'active', display_name: 'Kirana Two' }),
    )
    const { router } = renderApp(`/businesses/${ID}/profile`)
    expect(await screen.findByLabelText(/Legal name/)).toBeDisabled()
    expect(screen.getAllByText('Fixed once the business was submitted for review.')).toHaveLength(2)
    await user.clear(screen.getByLabelText('Business name'))
    await user.type(screen.getByLabelText('Business name'), 'Kirana Two')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Business details saved')).toBeInTheDocument()
    expect(currentPath(router)).toBe(`/businesses/${ID}/profile`)
  })

  it('support staff see the details but cannot change them', async () => {
    renderApp(`/businesses/${ID}/profile`)
    expect(await screen.findByLabelText('Business name')).toBeDisabled()
    expect(screen.queryByRole('button', { name: /Save/ })).not.toBeInTheDocument()
  })

  it('leaving with unsaved changes asks first', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const { router } = renderApp(`/businesses/${ID}/profile`)
    await user.type(await screen.findByLabelText(/Category/), 'Grocery')
    await user.click(screen.getByRole('link', { name: /^Owner/ }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Leave without saving?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(currentPath(router)).toBe(`/businesses/${ID}/profile`)
    await user.click(screen.getByRole('link', { name: /^Owner/ }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Leave without saving',
      }),
    )
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/owner`))
  })
})

describe('telephony part', () => {
  it('says when calling is paused for every business, here and on the overview', async () => {
    serveBusiness({ ...draftBusiness, calling_enabled: true })
    server.use(
      http.get(apiUrl('/admin/system/calling'), () =>
        HttpResponse.json({
          enabled: false,
          live_calls: 0,
          updated_at: '2026-12-13T15:15:32Z',
          updated_by: 'staff:01a2645e-3cbb-7d6e-a7bd-21098589e569',
        }),
      ),
    )
    renderApp(`/businesses/${ID}/telephony`)
    const notice = await screen.findByText('Calling is paused for every business.')
    expect(notice.closest('[role="alert"], [role="status"], div')).toHaveTextContent(
      'until calling is resumed on the System page.',
    )
    expect(screen.getByRole('link', { name: 'System' })).toHaveAttribute('href', '/system')

    renderApp(`/businesses/${ID}`)
    expect(await screen.findByText('On here, paused for every business')).toBeInTheDocument()
  })

  it('converts minutes and rupees, and keeps calls inside 09:00 to 21:00', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('patch', '/admin/businesses/:id', () => HttpResponse.json(draftBusiness))
    renderApp(`/businesses/${ID}/telephony`)
    const start = await screen.findByLabelText('Calls from')
    await user.clear(start)
    await user.type(start, '08:30')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(await screen.findByText('Calls may not start before 09:00 (TRAI).')).toBeInTheDocument()
    expect(seen).toHaveLength(0)

    await user.clear(start)
    await user.type(start, '10:30')
    await user.selectOptions(screen.getByLabelText('Caller ID'), 'ExoPhone (+918044554758)')
    await user.clear(screen.getByLabelText('Longest call, in minutes'))
    await user.type(screen.getByLabelText('Longest call, in minutes'), '7')
    await user.type(screen.getByLabelText(/Monthly spend limit/), '5000')
    await user.click(screen.getByLabelText('Calling is on for this business'))
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({
      calling_window_start: '10:30',
      default_caller_id: '7c1e2d3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      max_call_seconds: 420,
      monthly_spend_cap_paise: 500000,
      calling_enabled: false,
    })
  })

  it('lets the owner call lists, sending only that change', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('patch', '/admin/businesses/:id', () => HttpResponse.json(draftBusiness))
    renderApp(`/businesses/${ID}/telephony`)
    await user.click(await screen.findByLabelText('The owner may call contact lists'))
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ campaigns_enabled: true })
  })

  it('works with a server that does not know contact lists yet', async () => {
    signedInAs(admin)
    const { campaigns_enabled: _unknown, ...older } = draftBusiness
    server.use(http.get(apiUrl('/admin/businesses/:id'), () => HttpResponse.json(older)))
    const user = userEvent.setup()
    const seen = record('patch', '/admin/businesses/:id', () => HttpResponse.json(older))
    renderApp(`/businesses/${ID}/telephony`)
    const cap = await screen.findByLabelText('Calls per day')
    expect(screen.queryByLabelText('The owner may call contact lists')).toBeNull()
    await user.clear(cap)
    await user.type(cap, '55')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ daily_call_cap: 55 })
  })
})

describe('rate plan part', () => {
  it('assigns the chosen plan', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('put', '/admin/businesses/:id/rate-plan', () =>
      HttpResponse.json({
        id: 'a1',
        rate_plan: standardPlan,
        effective_from: '2026-12-09T07:00:00Z',
        effective_to: null,
        created_by: staffMe.user.id,
      }),
    )
    const { router } = renderApp(`/businesses/${ID}/rate-plan`)
    const plan = await screen.findByRole('radio', { name: 'Standard' })
    expect(plan).toHaveAccessibleDescription('₹10.00 per minute, rounded up to the next 60 seconds')
    await user.click(plan)
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/owner`))
    expect(seen[0]!.body).toEqual({ rate_plan_id: standardPlan.id })
  })
})

describe('owner part', () => {
  it('a known number with other details offers the details on file', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    let attempt = 0
    const seen = record('post', '/admin/businesses/:id/owner', () =>
      ++attempt === 1
        ? apiError(409, 'INVALID_STATE', 'This mobile number already belongs to an owner.', {
            on_file: { name: 'Ravi Kumar' },
          })
        : HttpResponse.json({ owner, changed: true, reused_existing_owner: true }),
    )
    renderApp(`/businesses/${ID}/owner`)
    await user.type(await screen.findByLabelText('Name'), 'Ravi K')
    await user.type(screen.getByLabelText('Mobile number'), '98765 43210')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(await screen.findByText(/On file: name Ravi Kumar/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Use the details on file' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Ravi Kumar')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    await waitFor(() => expect(seen).toHaveLength(2))
    expect(seen[1]!.body).toEqual({ display_name: 'Ravi Kumar', phone: '98765 43210', email: null })
  })

  it('refuses a number that is not an Indian mobile before sending', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/owner', () => HttpResponse.json({}))
    renderApp(`/businesses/${ID}/owner`)
    await user.type(await screen.findByLabelText('Name'), 'Ravi Kumar')
    await user.type(screen.getByLabelText('Mobile number'), '12345 67890')
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(
      await screen.findByText('Enter an Indian mobile number, for example 98765 43210.'),
    ).toBeInTheDocument()
    expect(seen).toHaveLength(0)
  })
})

describe('lifecycle actions', () => {
  it('submit asks first, naming the business, then confirms', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/submit', () =>
      HttpResponse.json({ ...draftBusiness, status: 'pending_review' }),
    )
    renderApp(`/businesses/${ID}`)
    await user.click(await screen.findByRole('button', { name: 'Submit for review' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Submit Example Kirana for review?',
    })
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Submit for review' }))
    expect(await screen.findByText('Example Kirana submitted for review')).toBeInTheDocument()
    expect(seen).toHaveLength(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('NOT_READY stays in the dialog with what is missing', async () => {
    signedInAs(admin)
    const user = userEvent.setup()
    record('post', '/admin/businesses/:id/submit', () =>
      apiError(422, 'NOT_READY', 'The business is not ready yet: Publish an agent profile.', {
        checks: ['agent_published'],
      }),
    )
    renderApp(`/businesses/${ID}`)
    await user.click(await screen.findByRole('button', { name: 'Submit for review' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Submit for review' }))
    expect(
      await within(dialog).findByText('The business is not ready yet: Publish an agent profile.'),
    ).toBeInTheDocument()
  })

  it('send back needs a note, and sends it', async () => {
    signedInAs(admin)
    serveBusiness({ ...draftBusiness, status: 'pending_review' })
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/send-back', () =>
      HttpResponse.json({ ...draftBusiness, status_reason: 'Fix the greeting.' }),
    )
    renderApp(`/businesses/${ID}`)
    expect(await screen.findByRole('button', { name: 'Approve' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send back' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Send Example Kirana back?' })
    await user.click(within(dialog).getByRole('button', { name: 'Send back' }))
    expect(within(dialog).getByText('Write the note first.')).toBeInTheDocument()
    expect(seen).toHaveLength(0)
    await user.type(within(dialog).getByLabelText('What needs fixing'), 'Fix the greeting.')
    await user.click(within(dialog).getByRole('button', { name: 'Send back' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ note: 'Fix the greeting.' })
  })

  it('suspend is a danger action with a reason; reactivate brings it back', async () => {
    signedInAs(admin)
    serveBusiness({ ...draftBusiness, status: 'active' })
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/suspend', () =>
      HttpResponse.json({ ...draftBusiness, status: 'suspended', status_reason: 'Owner asked' }),
    )
    renderApp(`/businesses/${ID}`)
    await user.click(await screen.findByRole('button', { name: 'Suspend' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Suspend Example Kirana?' })
    await user.type(within(dialog).getByLabelText('Reason'), 'Owner asked')
    await user.click(within(dialog).getByRole('button', { name: 'Suspend' }))
    expect(await screen.findByText('Example Kirana suspended')).toBeInTheDocument()
    expect(seen[0]!.body).toEqual({ reason: 'Owner asked' })
    expect(await screen.findByText('Suspended: no new calls are made')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reactivate' })).toBeInTheDocument()
  })

  it('support staff see readiness but no actions', async () => {
    serveBusiness({ ...draftBusiness, status: 'pending_review' })
    server.use(
      http.get(apiUrl('/admin/businesses/:id/readiness'), () => HttpResponse.json(readiness())),
    )
    renderApp(`/businesses/${ID}`)
    await screen.findByRole('heading', { name: 'Readiness' })
    expect(screen.queryByRole('heading', { name: 'Actions' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })
})

describe('audit part', () => {
  it('shows only this business, and loads older entries on request', async () => {
    const user = userEvent.setup()
    const asked: string[] = []
    const entry = (id: number, action: 'business.create' | 'business.update') => ({
      id,
      created_at: '2026-12-09T12:01:00Z',
      actor: { type: 'staff' as const, user_id: staffMe.user.id, display_name: 'Example Admin' },
      business_id: ID,
      action,
      entity: { type: 'business', id: ID },
      before: null,
      after: null,
      ip: null,
      request_id: null,
    })
    server.use(
      http.get(apiUrl('/admin/audit'), ({ request }) => {
        const url = new URL(request.url)
        asked.push(url.search)
        return HttpResponse.json(
          url.searchParams.get('cursor')
            ? { items: [entry(1, 'business.create')], next_cursor: null }
            : { items: [entry(2, 'business.update')], next_cursor: 'b2xk' },
        )
      }),
    )
    renderApp(`/businesses/${ID}/audit`)
    expect(await screen.findByRole('cell', { name: 'Edited a business' })).toBeInTheDocument()
    expect(asked[0]).toBe(`?business_id=${ID}&limit=50`)
    await user.click(screen.getByRole('button', { name: 'Show older entries' }))
    expect(await screen.findByRole('cell', { name: 'Created a business' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show older entries' })).not.toBeInTheDocument()
  })
})
