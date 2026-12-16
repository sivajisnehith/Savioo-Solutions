import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { Enrollment, SetupInfo } from '../../api/types'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { expectNoA11yViolations } from '../../test/a11y'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

const TOKEN = 'setup-token-example-0123456789abcdefghijklmno'
const who: SetupInfo = {
  display_name: 'Asha Rao',
  email: 'asha@example.test',
  expires_at: '2026-12-10T12:00:00Z',
}
const enrollment: Enrollment = {
  otpauth_uri:
    'otpauth://totp/Vaani:asha%40example.test?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Vaani',
  secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
}
const CODES = ['abcde-fghjk', 'mnpqr-stuvw', 'xyz23-45678', 'aaaaa-bbbbb', 'ccccc-ddddd']

/** Opens the page as a setup link does: the token in the fragment. */
function openLink(hash = `#token=${TOKEN}`) {
  window.history.replaceState(null, '', `/admin/setup${hash}`)
  return renderApp('/setup')
}

function useSetupApi(overrides: { complete?: Parameters<typeof http.post>[1] } = {}) {
  const bodies: Record<string, unknown[]> = { inspect: [], start: [], complete: [] }
  server.use(
    http.post(apiUrl('/auth/setup/inspect'), async ({ request }) => {
      bodies.inspect?.push(await request.json())
      return HttpResponse.json(who)
    }),
    http.post(apiUrl('/auth/setup/start'), async ({ request }) => {
      bodies.start?.push(await request.json())
      return HttpResponse.json(enrollment)
    }),
    http.post(
      apiUrl('/auth/setup/complete'),
      overrides.complete ??
        (async ({ request }) => {
          bodies.complete?.push(await request.json())
          return HttpResponse.json({ recovery_codes: CODES })
        }),
    ),
  )
  return bodies
}

afterEach(() => window.history.replaceState(null, '', '/'))

describe('setup page', () => {
  it('walks through password, authenticator and recovery codes, then to login', async () => {
    const user = userEvent.setup()
    const bodies = useSetupApi()
    const { router } = openLink()

    await findHeading('Choose a password')
    // The token is gone from the address bar at once (history, screenshots).
    expect(window.location.hash).toBe('')
    expect(screen.getByText('Asha Rao')).toBeInTheDocument()
    expect(screen.getByText('Password').closest('li')).toHaveAttribute('aria-current', 'step')
    const password = screen.getByLabelText('New password')
    expect(password).toHaveAttribute('autocomplete', 'new-password')
    await user.type(password, 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await findHeading('Set up your authenticator')
    expect(
      await screen.findByRole('img', { name: 'QR code for your authenticator app' }),
    ).toHaveAttribute('src', expect.stringMatching(/^data:image\/svg\+xml/))
    expect(screen.getByText('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Code from the app'), '123456')
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await findHeading('Save your recovery codes')
    const list = screen.getByRole('list', { name: 'Recovery codes' })
    expect(list).toHaveTextContent(CODES.join(''))
    expect(bodies.inspect).toEqual([{ token: TOKEN }])
    expect(bodies.start).toEqual([{ token: TOKEN }])
    expect(bodies.complete).toEqual([
      { token: TOKEN, password: 'a long enough password', code: '123456' },
    ])

    // Finish needs the confirmation.
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    expect(
      screen.getByRole('checkbox', { name: 'I have saved my recovery codes' }),
    ).toHaveAccessibleDescription('Confirm that you saved the codes.')
    expect(currentPath(router)).toBe('/setup')
    await user.click(screen.getByRole('checkbox', { name: 'I have saved my recovery codes' }))
    await user.click(screen.getByRole('button', { name: 'Finish' }))

    await findHeading('Log in')
    expect(currentPath(router)).toBe('/login?reason=setup-done')
    expect(screen.getByRole('status')).toHaveTextContent('Your account is ready. Log in.')
  })

  it('refuses a short password before calling the server', async () => {
    const user = userEvent.setup()
    const bodies = useSetupApi()
    openLink()
    const password = await screen.findByLabelText('New password')
    await user.type(password, 'short')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(password).toHaveAccessibleDescription('Use at least 10 characters.')
    expect(bodies.start).toEqual([])
  })

  it('a wrong code: says so, clears the field, stays on the step', async () => {
    const user = userEvent.setup()
    useSetupApi({
      complete: () => apiError(422, 'OTP_INVALID', 'That code is not right. Try the current code.'),
    })
    openLink()
    await user.type(await screen.findByLabelText('New password'), 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    const code = await screen.findByLabelText('Code from the app')
    await user.type(code, '000000')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await waitFor(() =>
      expect(code).toHaveAccessibleDescription(
        'That code is not right. Enter the current code from your app.',
      ),
    )
    expect(code).toHaveValue('')
  })

  it('a password the server refuses sends the person back to step 1 with the reason', async () => {
    const user = userEvent.setup()
    useSetupApi({
      complete: () =>
        apiError(422, 'VALIDATION_FAILED', 'Use at most 256 characters.', {
          fields: { password: 'Use at most 256 characters.' },
        }),
    })
    openLink()
    await user.type(await screen.findByLabelText('New password'), 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await user.type(await screen.findByLabelText('Code from the app'), '123456')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await findHeading('Choose a password')
    expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
      'Use at most 256 characters.',
    )
    expect(screen.getByLabelText('New password')).toHaveValue('a long enough password')
    expect(screen.getByLabelText('New password')).toHaveFocus()
  })

  it('a used or expired link ends at a clear dead end', async () => {
    server.use(
      http.post(apiUrl('/auth/setup/inspect'), () =>
        apiError(404, 'NOT_FOUND', 'This link is invalid, used or expired. Ask for a new one.'),
      ),
    )
    openLink()
    await findHeading('This link does not work')
    expect(screen.getByRole('alert')).toHaveTextContent('Ask your platform admin for a new one.')
  })

  it('a link without a token never calls the server', async () => {
    const bodies = useSetupApi()
    openLink('')
    await findHeading('This link does not work')
    expect(bodies.inspect).toEqual([])
  })

  it('has no accessibility violations on the authenticator step', async () => {
    const user = userEvent.setup()
    useSetupApi()
    openLink()
    await user.type(await screen.findByLabelText('New password'), 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('img', { name: 'QR code for your authenticator app' })
    await expectNoA11yViolations(document.body)
  })
})
