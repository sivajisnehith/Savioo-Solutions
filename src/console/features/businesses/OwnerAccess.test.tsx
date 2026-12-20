// The Owner tab's owner-app access: setup progress and a one-time setup link (F-6).
import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Me, Owner } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, owner, staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const admin: Me = { ...staffMe, permissions: [...staffMe.permissions, 'admin:business:write'] }
const LINK_URL = 'https://voice.savioo.in/app/setup#token=abc123'

function given(me: Me, who: Owner) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(me)),
    http.get(apiUrl('/admin/businesses/:id'), () => HttpResponse.json(draftBusiness)),
    http.get(apiUrl('/admin/businesses/:id/owner'), () => HttpResponse.json({ owner: who })),
  )
}

async function accessPanel() {
  return screen.findByRole('region', { name: 'Owner app access' })
}

describe('owner app access', () => {
  it('without an email, asks for one first and offers no link', async () => {
    given(admin, owner)
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    expect(within(panel).getByText('Not set up')).toBeInTheDocument()
    expect(
      within(panel).getByText("Add the owner's email first: it is their login name."),
    ).toBeInTheDocument()
    expect(within(panel).queryByRole('button')).not.toBeInTheDocument()
  })

  it('creates a setup link, shown once with a copy button and its expiry', async () => {
    const user = userEvent.setup()
    given(admin, { ...owner, email: 'ravi@example.test' })
    let made = 0
    server.use(
      http.post(apiUrl('/admin/businesses/:id/owner/setup-link'), () => {
        made += 1
        return HttpResponse.json(
          { url: LINK_URL, expires_at: '2026-12-16T10:00:00Z' },
          { status: 201 },
        )
      }),
    )
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    await user.click(within(panel).getByRole('button', { name: 'Create setup link' }))
    const link = await within(panel).findByLabelText('Setup link for Ravi Kumar')
    expect(link).toHaveValue(LINK_URL)
    expect(link).toHaveAttribute('readonly')
    expect(within(panel).getByRole('button', { name: 'Copy' })).toBeInTheDocument()
    expect(within(panel).getByText(/it is shown only once/)).toHaveTextContent('16 Dec 2026')
    expect(made).toBe(1)
    await expectNoA11yViolations(document.body)
  })

  it('shows an owner who can log in, and offers a new link for a forgotten password', async () => {
    given(admin, {
      ...owner,
      email: 'ravi@example.test',
      status: 'active',
      password_set: true,
      google_linked: true,
    })
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    expect(within(panel).getByText('Can log in')).toBeInTheDocument()
    expect(
      within(panel).getByText('Logs in at /app with a password and Google.'),
    ).toBeInTheDocument()
    expect(
      within(panel).getByRole('button', { name: 'Create a new setup link' }),
    ).toBeInTheDocument()
  })

  it('a link waiting to be used says until when', async () => {
    given(admin, {
      ...owner,
      email: 'ravi@example.test',
      pending_link_expires_at: '2026-12-16T10:00:00Z',
    })
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    expect(within(panel).getByText('Link sent')).toBeInTheDocument()
    expect(within(panel).getByText(/works until 16 Dec 2026/)).toBeInTheDocument()
  })

  it('a refusal from the server is shown in the panel', async () => {
    const user = userEvent.setup()
    given(admin, { ...owner, email: 'ravi@example.test' })
    server.use(
      http.post(apiUrl('/admin/businesses/:id/owner/setup-link'), () =>
        apiError(409, 'INVALID_STATE', "This owner's account is disabled."),
      ),
    )
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    await user.click(within(panel).getByRole('button', { name: 'Create setup link' }))
    expect(await within(panel).findByText("This owner's account is disabled.")).toBeInTheDocument()
  })

  it('support staff see the progress but cannot make links', async () => {
    given(staffMe, { ...owner, email: 'ravi@example.test' })
    renderApp(`/businesses/${ID}/owner`)
    const panel = await accessPanel()
    expect(within(panel).getByText('Not set up')).toBeInTheDocument()
    expect(within(panel).queryByRole('button')).not.toBeInTheDocument()
  })
})
