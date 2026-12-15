// The System page's calling switch (Phase 3 F-6).
import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { findHeading, renderApp } from '../../test/render-app'

const admin: Me = { ...staffMe, permissions: [...staffMe.permissions, 'admin:system:flags'] }
const ON = { enabled: true, live_calls: 1, updated_at: null, updated_by: null }

function given(state: object = ON) {
  const sent: unknown[] = []
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(admin)),
    http.get(apiUrl('/admin/system/calling'), () => HttpResponse.json(state)),
    http.put(apiUrl('/admin/system/calling'), async ({ request }) => {
      const body = (await request.json()) as { enabled: boolean }
      sent.push(body)
      return HttpResponse.json({
        enabled: body.enabled,
        live_calls: 1,
        updated_at: '2026-12-13T05:00:00Z',
        updated_by: 'staff:x',
      })
    }),
  )
  return sent
}

describe('system page', () => {
  it('pauses all calling after asking why, and says calls in progress finish', async () => {
    const user = userEvent.setup()
    const sent = given()
    renderApp('/system')
    await findHeading('System')
    const calling = await screen.findByRole('region', { name: 'Calling' })
    expect(within(calling).getByText('On')).toBeInTheDocument()
    expect(within(calling).getByText('never changed')).toBeInTheDocument()
    await expectNoA11yViolations(document.body)

    await user.click(within(calling).getByRole('button', { name: 'Pause all calling' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Pause calling for every business?',
    })
    expect(dialog).toHaveTextContent('The call in progress goes on to its end.')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Pause calling' }))
    expect(within(dialog).getByText('Say why, in at least 3 characters.')).toBeInTheDocument()
    expect(sent).toEqual([])

    await user.type(within(dialog).getByLabelText('Reason'), '  Exotel outage  ')
    await user.click(within(dialog).getByRole('button', { name: 'Pause calling' }))
    expect(await screen.findByText('Calling paused for every business')).toBeInTheDocument()
    expect(sent).toEqual([{ enabled: false, reason: 'Exotel outage' }])
    expect(within(calling).getByText('Paused')).toBeInTheDocument()
    expect(within(calling).getByRole('button', { name: 'Resume calling' })).toBeInTheDocument()
  })

  it('a failed change stays in the dialog', async () => {
    const user = userEvent.setup()
    given({ ...ON, enabled: false })
    server.use(
      http.put(apiUrl('/admin/system/calling'), () =>
        apiError(403, 'FORBIDDEN', 'You are not allowed to do this.'),
      ),
    )
    renderApp('/system')
    await user.click(await screen.findByRole('button', { name: 'Resume calling' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.type(within(dialog).getByLabelText('Reason'), 'fixed')
    await user.click(within(dialog).getByRole('button', { name: 'Resume calling' }))
    expect(await within(dialog).findByText('You are not allowed to do this.')).toBeInTheDocument()
  })
})
