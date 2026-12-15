import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { pendingLogin, staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { expectNoA11yViolations } from '../../test/a11y'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

async function enterPassword(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Email'), 'admin@example.test')
  await user.type(screen.getByLabelText('Password'), 'correct horse battery')
  await user.click(screen.getByRole('button', { name: 'Continue' }))
}

describe('login page', () => {
  it('logs in with password then code, and lands on the page asked for', async () => {
    const user = userEvent.setup()
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/second-factor/verify'), async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(staffMe)
      }),
    )
    const { router } = renderApp('/login?next=%2Faudit%3Faction%3Dauth.login')
    expect(await screen.findByLabelText('Email')).toHaveFocus()
    await enterPassword(user)

    await findHeading('Enter your code')
    expect(screen.getByText('a••••@example.test')).toBeInTheDocument()
    const code = screen.getByLabelText('Authenticator code')
    expect(code).toHaveFocus()
    expect(code).toHaveAttribute('autocomplete', 'one-time-code')
    // Six digits send themselves; spaces from a paste are dropped.
    await user.type(code, '123 456')

    await findHeading('Audit log')
    expect(currentPath(router)).toBe('/audit?action=auth.login')
    expect(sent).toEqual([{ pending_id: pendingLogin.pending_id, code: '123456' }])
  })

  it('ignores a "next" that points to another site', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/login?next=%2F%2Fevil.example%2Fsteal')
    await enterPassword(user)
    await user.type(await screen.findByLabelText('Authenticator code'), '123456')
    await findHeading('Businesses')
    expect(currentPath(router)).toBe('/businesses')
  })

  it('wrong password: one message, email kept, password cleared', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/password/login'), () =>
        apiError(
          401,
          'INVALID_CREDENTIALS',
          'Email or password is wrong, or the account is locked for a few minutes.',
        ),
      ),
    )
    renderApp('/login')
    await enterPassword(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email or password is wrong, or the account is locked for a few minutes.',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('admin@example.test')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Password')).toHaveFocus()
  })

  it('says when to try again after too many attempts', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/password/login'), () =>
        apiError(429, 'RATE_LIMITED', 'Too many requests.', { retry_after_seconds: 40 }),
      ),
    )
    renderApp('/login')
    await enterPassword(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in 40 seconds.',
    )
  })

  it('checks the fields before calling the server', async () => {
    const user = userEvent.setup()
    let called = false
    server.use(
      http.post(apiUrl('/auth/password/login'), () => {
        called = true
        return HttpResponse.json(pendingLogin)
      }),
    )
    renderApp('/login')
    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email address.')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.')
    expect(called).toBe(false)
  })

  it('wrong code: says so under the field, clears it and stays', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/second-factor/verify'), () =>
        apiError(422, 'OTP_INVALID', 'That code is not right. Try the current code.'),
      ),
    )
    renderApp('/login')
    await enterPassword(user)
    const code = await screen.findByLabelText('Authenticator code')
    await user.type(code, '000000')
    await waitFor(() =>
      expect(code).toHaveAccessibleDescription(
        'That code is not right. Enter the current code from your app.',
      ),
    )
    expect(code).toHaveValue('')
    expect(code).toHaveFocus()
  })

  it('an expired login goes back to the password step and says why', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/second-factor/verify'), () =>
        apiError(422, 'OTP_EXPIRED', 'This login has expired. Enter your password again.'),
      ),
    )
    renderApp('/login')
    await enterPassword(user)
    await user.type(await screen.findByLabelText('Authenticator code'), '123456')
    await findHeading('Log in')
    expect(screen.getByRole('status')).toHaveTextContent(
      'That took too long. Enter your password again.',
    )
  })

  it('accepts a recovery code instead, normalised before sending', async () => {
    const user = userEvent.setup()
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/second-factor/verify'), async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(staffMe)
      }),
    )
    renderApp('/login')
    await enterPassword(user)
    await user.click(await screen.findByRole('button', { name: 'Use a recovery code instead' }))
    await findHeading('Use a recovery code')
    const field = screen.getByLabelText('Recovery code')
    expect(field).toHaveFocus()
    await user.type(field, 'ABCDE-FGHJK')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    await findHeading('Businesses')
    expect(sent).toEqual([{ pending_id: pendingLogin.pending_id, code: 'abcde-fghjk' }])
  })

  it('shows why the person was sent here', async () => {
    renderApp('/login?reason=expired')
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your session ended. Log in again to continue.',
    )
  })

  it('has no accessibility violations', async () => {
    renderApp('/login')
    await screen.findByLabelText('Email')
    await expectNoA11yViolations(document.body)
  })
})
