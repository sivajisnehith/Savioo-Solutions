// Staff reset a forgotten password by email: the link on the login page, asking for the
// email, and choosing the new password from the link (the authenticator stays).
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { expectNoA11yViolations } from '../../test/a11y'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

afterEach(() => window.history.replaceState(null, '', '/'))

function signedOut() {
  server.use(http.get(apiUrl('/me'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')))
}

describe('forgot password', () => {
  it('the login page links to it, carrying the email typed so far', async () => {
    const user = userEvent.setup()
    signedOut()
    const { router } = renderApp('/login')
    await findHeading('Log in')
    await user.type(screen.getByLabelText('Email'), 'asha@example.com')
    await user.click(screen.getByRole('link', { name: 'Forgot password?' }))
    await findHeading('Forgot your password?')
    expect(currentPath(router)).toBe('/forgot')
    expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com')
  })

  it('emails a link and never says whether the account exists', async () => {
    const user = userEvent.setup()
    signedOut()
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/staff/password/reset/request'), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ link_valid_minutes: 60 }, { status: 202 })
      }),
    )
    renderApp('/forgot')
    await findHeading('Forgot your password?')
    expect(screen.getByText(/Your authenticator app stays the same/)).toBeInTheDocument()
    await expectNoA11yViolations(document.body)

    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    expect(screen.getByText('Enter the email you log in with.')).toBeInTheDocument()
    expect(bodies).toEqual([])

    await user.type(screen.getByLabelText('Email'), 'asha@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    await findHeading('Check your email')
    expect(
      screen.getByText(
        'If asha@example.com has a staff account, a link to choose a new password is on its way.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('The link works once, for 60 minutes.')).toBeInTheDocument()
    expect(bodies).toEqual([{ email: 'asha@example.com' }])
  })

  it('without email on the server, says to ask an admin', async () => {
    const user = userEvent.setup()
    signedOut()
    server.use(
      http.post(apiUrl('/auth/staff/password/reset/request'), () =>
        apiError(503, 'EMAIL_UNAVAILABLE', 'We cannot send email right now.'),
      ),
    )
    renderApp('/forgot')
    await user.type(await screen.findByLabelText('Email'), 'asha@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    expect(
      await screen.findByText(
        'We cannot send email right now. Ask a platform admin to reset your access.',
      ),
    ).toBeInTheDocument()
  })
})

describe('choosing the new password from the link', () => {
  function serveLink() {
    const completed: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/staff/password/reset/inspect'), () =>
        HttpResponse.json({
          display_name: 'Asha Rao',
          email: 'asha@example.com',
          expires_at: '2026-12-14T17:30:00Z',
        }),
      ),
      http.post(apiUrl('/auth/staff/password/reset/complete'), async ({ request }) => {
        completed.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    return completed
  }

  it('saves the password and sends them to log in with their code', async () => {
    const user = userEvent.setup()
    signedOut()
    const completed = serveLink()
    window.history.replaceState(null, '', '/reset#token=tok123')
    const { router } = renderApp('/reset#token=tok123')
    await findHeading('Choose a new password')
    expect(await screen.findByText(/For Asha Rao \(asha@example.com\)/)).toBeInTheDocument()
    expect(window.location.hash).toBe('') // the token left the address bar
    await expectNoA11yViolations(document.body)

    await user.type(screen.getByLabelText('New password'), 'short')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))
    expect(screen.getByText('Use at least 10 characters.')).toBeInTheDocument()

    await user.clear(screen.getByLabelText('New password'))
    await user.type(screen.getByLabelText('New password'), 'a brand new staff passphrase')
    await user.click(screen.getByRole('button', { name: 'Save new password' }))

    await waitFor(() => expect(currentPath(router)).toBe('/login?reason=password-reset'))
    expect(
      await screen.findByText(
        'Your password is changed. Log in with it and a code from your authenticator app.',
      ),
    ).toBeInTheDocument()
    expect(completed).toEqual([{ token: 'tok123', password: 'a brand new staff passphrase' }])
  })

  it('a used or expired link says so and offers a new one', async () => {
    signedOut()
    server.use(
      http.post(apiUrl('/auth/staff/password/reset/inspect'), () =>
        apiError(404, 'NOT_FOUND', 'This link is invalid, used or expired.'),
      ),
    )
    window.history.replaceState(null, '', '/reset#token=old')
    renderApp('/reset#token=old')
    await findHeading('This link does not work')
    expect(screen.getByRole('link', { name: 'Email me a new link' })).toHaveAttribute(
      'href',
      '/forgot',
    )
  })
})
