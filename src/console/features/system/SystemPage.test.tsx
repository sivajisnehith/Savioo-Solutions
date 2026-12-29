// The System page's switches: calling (Phase 3 F-6) and the call queue.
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

describe('call queue switch', () => {
  function givenQueue(state: { enabled: boolean; waiting_calls: number }) {
    given()
    const sent: unknown[] = []
    server.use(
      http.get(apiUrl('/admin/system/call-queue'), () =>
        HttpResponse.json({ ...state, updated_at: null, updated_by: null }),
      ),
      http.put(apiUrl('/admin/system/call-queue'), async ({ request }) => {
        const body = (await request.json()) as { enabled: boolean }
        sent.push(body)
        return HttpResponse.json({
          ...state,
          enabled: body.enabled,
          updated_at: '2026-12-29T05:00:00Z',
          updated_by: 'staff:x',
        })
      }),
    )
    return sent
  }

  it('is switched on with a reason, without touching the calling switch', async () => {
    const user = userEvent.setup()
    const sent = givenQueue({ enabled: false, waiting_calls: 0 })
    renderApp('/system')
    const queue = await screen.findByRole('region', { name: 'Call queue' })
    expect(within(queue).getByText('Off')).toBeInTheDocument()
    await user.click(within(queue).getByRole('button', { name: 'Switch on the queue' }))
    const dialog = await screen.findByRole('alertdialog', {
      name: 'Switch on the call queue for every business?',
    })
    await user.click(within(dialog).getByRole('button', { name: 'Switch on' }))
    expect(within(dialog).getByText('Say why, in at least 3 characters.')).toBeInTheDocument()
    await user.type(within(dialog).getByLabelText('Reason'), 'first try{Enter}')
    expect(await screen.findByText('Call queue switched on')).toBeInTheDocument()
    expect(sent).toEqual([{ enabled: true, reason: 'first try' }])
    expect(within(queue).getByText('On')).toBeInTheDocument()
    const calling = screen.getByRole('region', { name: 'Calling' })
    expect(within(calling).getByRole('button', { name: 'Pause all calling' })).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('says that calls already waiting still ring when it is switched off', async () => {
    const user = userEvent.setup()
    givenQueue({ enabled: true, waiting_calls: 3 })
    renderApp('/system')
    await user.click(await screen.findByRole('button', { name: 'Switch off the queue' }))
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'The 3 calls already waiting still ring.',
    )
  })

  it('that cannot be loaded leaves the calling switch usable', async () => {
    given()
    server.use(
      http.get(apiUrl('/admin/system/call-queue'), () =>
        apiError(403, 'FORBIDDEN', 'Not allowed.'),
      ),
    )
    renderApp('/system')
    expect(await screen.findByText('Not allowed.')).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Calling' })).toBeInTheDocument()
  })

  it('is hidden on a server that does not have it yet', async () => {
    given()
    server.use(
      http.get(apiUrl('/admin/system/call-queue'), () => apiError(404, 'NOT_FOUND', 'Not found.')),
    )
    renderApp('/system')
    expect(await screen.findByRole('region', { name: 'Calling' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Call queue' })).not.toBeInTheDocument()
    expect(screen.queryByText('Not found.')).not.toBeInTheDocument()
  })
})
