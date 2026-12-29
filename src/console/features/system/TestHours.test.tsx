// Test hours on the System page: our own numbers, callable at any hour.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../test/a11y'
import { staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { renderApp } from '../../test/render-app'

const OFF = {
  enabled: false,
  start: '00:00',
  end: '23:59',
  phones: [],
  updated_by: null,
  updated_at: null,
}

function given(answer?: () => Response) {
  const sent: Record<string, unknown>[] = []
  server.use(
    http.get(apiUrl('/me'), () =>
      HttpResponse.json({
        ...staffMe,
        permissions: [...staffMe.permissions, 'admin:system:flags'],
      }),
    ),
    http.get(apiUrl('/admin/system/test-hours'), () => HttpResponse.json(OFF)),
    http.put(apiUrl('/admin/system/test-hours'), async ({ request }) => {
      const { reason, ...rest } = (await request.json()) as Record<string, unknown>
      sent.push({ ...rest, reason })
      return (
        answer?.() ??
        HttpResponse.json({
          ...rest,
          phones: ['+919876543210'],
          updated_by: 'staff:x',
          updated_at: '2026-12-29T17:00:00Z',
        })
      )
    }),
  )
  return sent
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  renderApp('/system')
  await user.click(await screen.findByRole('button', { name: 'Edit test hours' }))
  return screen.findByRole('dialog', { name: 'Edit test hours' })
}

describe('test hours', () => {
  it('are set for given numbers, also past midnight', async () => {
    const user = userEvent.setup()
    const sent = given()
    const dialog = await openDialog(user)
    await expectNoA11yViolations(document.body)
    await user.click(within(dialog).getByRole('checkbox'))
    const from = within(dialog).getByLabelText('From')
    const to = within(dialog).getByLabelText('To')
    await user.clear(from)
    await user.type(from, '21:00')
    await user.clear(to)
    await user.type(to, '02:00')
    await user.type(within(dialog).getByLabelText('Test numbers'), '98765 43210, 98765 43211')
    await user.click(within(dialog).getByRole('button', { name: 'Save test hours' }))
    expect(within(dialog).getByText('Say why, in at least 3 characters.')).toBeInTheDocument()
    expect(sent).toEqual([])

    await user.type(within(dialog).getByLabelText('Reason'), 'night test{Enter}')
    expect(await screen.findByText('Test hours saved')).toBeInTheDocument()
    expect(sent).toEqual([
      {
        enabled: true,
        start: '21:00',
        end: '02:00',
        phones: ['98765 43210', '98765 43211'],
        reason: 'night test',
      },
    ])
    const card = screen.getByRole('region', { name: 'Test hours' })
    expect(within(card).getByText('On')).toBeInTheDocument()
    expect(within(card).getByText('21:00 to 02:00 the next day, India time')).toBeInTheDocument()
    expect(within(card).getByText('+919876543210')).toBeInTheDocument()
  })

  it('a number the server refuses is shown on its field, and nothing typed is lost', async () => {
    const user = userEvent.setup()
    given(() =>
      apiError(422, 'VALIDATION_FAILED', '123 is not an Indian mobile number.', {
        fields: { phones: '123 is not an Indian mobile number.' },
      }),
    )
    const dialog = await openDialog(user)
    await user.type(within(dialog).getByLabelText('Test numbers'), '123')
    await user.type(within(dialog).getByLabelText('Reason'), 'night test{Enter}')
    expect(await within(dialog).findAllByText('123 is not an Indian mobile number.')).toHaveLength(
      1,
    )
    expect(within(dialog).getByLabelText('Test numbers')).toHaveValue('123')
    expect(within(dialog).getByLabelText('Test numbers')).toHaveAttribute('aria-invalid', 'true')
  })

  it('are hidden on a server that does not have them yet', async () => {
    given()
    server.use(
      http.get(apiUrl('/admin/system/test-hours'), () => apiError(404, 'NOT_FOUND', 'Not found.')),
    )
    renderApp('/system')
    expect(await screen.findByRole('region', { name: 'Calling' })).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Test hours' })).not.toBeInTheDocument(),
    )
  })
})
