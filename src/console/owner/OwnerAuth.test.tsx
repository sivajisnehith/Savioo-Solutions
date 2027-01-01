// The owner app's way in (Phase 3 step F-1): login, Google errors, forgot password, and
// setting a password from a link.
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ownerMe, staffMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { currentPath, findHeading, renderOwnerApp } from '../test/render-app'
import { appKind, isOwnerPath } from '../lib/app-kind'

const TOKEN = 'owner-link-token-0123456789abcdefghijklmnopqrstuv'
const setupInfo = {
  display_name: 'Ravi Kumar',
  email: 'ravi@example.test',
  expires_at: '2026-12-16T10:00:00Z',
  password_set: false,
  purpose: 'setup' as const,
}

afterEach(() => window.history.replaceState(null, '', '/'))

function loggedOut() {
  server.use(http.get(apiUrl('/me'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')))
}

describe('owner app paths', () => {
  it('is chosen for /app and nothing that only starts with the same letters', () => {
    expect(isOwnerPath('/app')).toBe(true)
    expect(isOwnerPath('/app/login')).toBe(true)
    expect(isOwnerPath('/apple')).toBe(false)
    expect(isOwnerPath('/admin/login')).toBe(false)
    // Every request names its app, so each reads only its own login.
    expect(appKind('/app/history')).toBe('owner')
    expect(appKind('/admin/businesses')).toBe('staff')
  })
})

describe('owner login', () => {
  it('logs in with email and password and lands on the business', async () => {
    const user = userEvent.setup()
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/owner/login'), async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json(ownerMe)
      }),
    )
    const { router } = renderOwnerApp('/login')
    await findHeading('Log in')
    expect(document.title).toBe('Log in · Savioo')
    await user.type(screen.getByLabelText('Email'), ' ravi@example.test ')
    await user.type(screen.getByLabelText('Password'), 'correct horse battery')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    await findHeading('Overview')
    expect(currentPath(router)).toBe('/')
    expect(sent).toEqual([{ email: 'ravi@example.test', password: 'correct horse battery' }])
  })

  it('goes from email straight to password, and sends newcomers to the website', async () => {
    const user = userEvent.setup()
    renderOwnerApp('/login')
    await user.click(await screen.findByLabelText('Email'))
    await user.tab()
    expect(screen.getByLabelText('Password')).toHaveFocus()
    expect(screen.getByRole('link', { name: 'Book a Pilot' })).toHaveAttribute(
      'href',
      '/#book-a-pilot',
    )
    expect(screen.getByRole('img', { name: 'Savioo Solutions' })).toBeInTheDocument()
  })

  it('offers Google as a plain link to the backend', async () => {
    renderOwnerApp('/login')
    const google = await screen.findByRole('link', { name: 'Continue with Google' })
    expect(google).toHaveAttribute('href', '/api/v1/auth/google/start')
    await expectNoA11yViolations(document.body)
  })

  it.each([
    ['no_account', 'There is no Savioo account for that Google account.'],
    ['cancelled', 'Google sign-in was cancelled.'],
    ['something-new', 'Google sign-in did not work.'],
  ])('explains google_error=%s', async (code, words) => {
    renderOwnerApp(`/login?google_error=${code}`)
    expect(await screen.findByText(new RegExp(words.replace('.', '\\.')))).toBeInTheDocument()
  })

  it('wrong password: one message, email kept, password cleared', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/owner/login'), () =>
        apiError(401, 'INVALID_CREDENTIALS', 'Email or password is wrong.'),
      ),
    )
    renderOwnerApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'ravi@example.test')
    await user.type(screen.getByLabelText('Password'), 'not it at all')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is wrong.')
    expect(screen.getByLabelText('Email')).toHaveValue('ravi@example.test')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('a page asked for before login opens after it', async () => {
    const user = userEvent.setup()
    loggedOut()
    const { router } = renderOwnerApp('/')
    await findHeading('Log in')
    expect(currentPath(router)).toBe('/login')
    server.use(
      http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
      http.post(apiUrl('/auth/owner/login'), () => HttpResponse.json(ownerMe)),
    )
    await user.type(screen.getByLabelText('Email'), 'ravi@example.test')
    await user.type(screen.getByLabelText('Password'), 'correct horse battery')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    await findHeading('Overview')
  })

  it('a staff session is pointed to the staff console', async () => {
    server.use(http.get(apiUrl('/me'), () => HttpResponse.json(staffMe)))
    renderOwnerApp('/')
    await findHeading('This app is for business owners')
    expect(screen.getByRole('link', { name: 'Open the staff console' })).toHaveAttribute(
      'href',
      '/admin/',
    )
  })

  it('logs out back to the login page', async () => {
    const user = userEvent.setup()
    server.use(http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)))
    const { router } = renderOwnerApp('/account')
    await findHeading('Account')
    await user.click(screen.getByRole('button', { name: 'Log out' }))
    await findHeading('Log in')
    expect(currentPath(router)).toBe('/login?reason=logged-out')
    expect(screen.getByRole('status')).toHaveTextContent('You have logged out.')
  })
})

describe('forgot password', () => {
  it('carries the typed email over and confirms without saying whether it exists', async () => {
    const user = userEvent.setup()
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/password/reset/request'), async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json({ link_valid_minutes: 60 }, { status: 202 })
      }),
    )
    renderOwnerApp('/login')
    await user.type(await screen.findByLabelText('Email'), 'ravi@example.test')
    await user.click(screen.getByRole('link', { name: 'Forgot password?' }))

    await findHeading('Forgot your password?')
    expect(screen.getByText('Or ask your Savioo contact')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('ravi@example.test')
    await expectNoA11yViolations(document.body)
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))

    await findHeading('Check your email')
    expect(
      screen.getByText(/If ravi@example\.test has a Savioo account, a link .* is on its way\./),
    ).toBeInTheDocument()
    expect(screen.getByText('The link works once, for 60 minutes.')).toBeInTheDocument()
    expect(sent).toEqual([{ email: 'ravi@example.test' }])
  })

  it('checks the email before sending', async () => {
    const user = userEvent.setup()
    renderOwnerApp('/forgot')
    const email = await screen.findByLabelText('Email')
    await user.type(email, 'not an email')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    expect(email).toHaveAccessibleDescription(
      expect.stringContaining('Enter an email address, like name@example.com.'),
    )
  })

  it('without email on the server, sends the owner to their contact', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/password/reset/request'), () =>
        apiError(503, 'EMAIL_UNAVAILABLE', 'We cannot send email right now.'),
      ),
    )
    renderOwnerApp('/forgot')
    await user.type(await screen.findByLabelText('Email'), 'ravi@example.test')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    expect(
      await screen.findByText(/Ask your Savioo contact for a new link instead\./),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })

  it('too many requests: says to wait', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/auth/password/reset/request'), () =>
        apiError(429, 'RATE_LIMITED', 'Too many requests.', { retry_after_seconds: 30 }),
      ),
    )
    renderOwnerApp('/forgot')
    await user.type(await screen.findByLabelText('Email'), 'ravi@example.test')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})

describe('setting a password from a link', () => {
  function openLink(hash = `#token=${TOKEN}`) {
    window.history.replaceState(null, '', `/app/setup${hash}`)
    return renderOwnerApp('/setup')
  }

  function useLinkApi(info: object = setupInfo, complete?: Parameters<typeof http.post>[1]) {
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/auth/owner/setup/inspect'), () => HttpResponse.json(info)),
      http.post(
        apiUrl('/auth/owner/setup/complete'),
        complete ??
          (async ({ request }) => {
            bodies.push(await request.json())
            return HttpResponse.json(ownerMe)
          }),
      ),
      http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    )
    return bodies
  }

  it('first password: saves it and logs the owner in', async () => {
    const user = userEvent.setup()
    const bodies = useLinkApi()
    const { router } = openLink()
    await findHeading('Choose your password')
    expect(window.location.hash).toBe('') // gone from the address bar at once
    expect(screen.getByText('Ravi Kumar')).toBeInTheDocument()
    const password = screen.getByLabelText('New password')
    expect(password).toHaveFocus()
    expect(password).toHaveAttribute('autocomplete', 'new-password')
    await expectNoA11yViolations(document.body)

    await user.type(password, 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Save and log in' }))
    await findHeading('Overview')
    expect(currentPath(router)).toBe('/')
    expect(bodies).toEqual([{ token: TOKEN, password: 'a long enough password' }])
  })

  it('a reset link asks for a new password', async () => {
    useLinkApi({ ...setupInfo, purpose: 'reset', password_set: true })
    openLink()
    await findHeading('Choose a new password')
    expect(screen.getByText(/Your other devices are logged out\./)).toBeInTheDocument()
  })

  it('refuses a short password before calling the server', async () => {
    const user = userEvent.setup()
    const bodies = useLinkApi()
    openLink()
    const password = await screen.findByLabelText('New password')
    await user.type(password, 'short')
    await user.click(screen.getByRole('button', { name: 'Save and log in' }))
    await waitFor(() =>
      expect(password).toHaveAccessibleDescription(
        expect.stringContaining('Use at least 10 characters.'),
      ),
    )
    expect(bodies).toEqual([])
  })

  it('a dead link offers the ways to get a new one', async () => {
    server.use(
      http.post(apiUrl('/auth/owner/setup/inspect'), () =>
        apiError(404, 'NOT_FOUND', 'This link is invalid, used or expired.'),
      ),
    )
    openLink()
    await findHeading('This link does not work')
    expect(screen.getByRole('link', { name: 'Get a new link' })).toBeInTheDocument()
  })

  it('a link without a token is dead without asking the server', async () => {
    let asked = false
    server.use(
      http.post(apiUrl('/auth/owner/setup/inspect'), () => {
        asked = true
        return HttpResponse.json(setupInfo)
      }),
    )
    openLink('')
    await findHeading('This link does not work')
    expect(asked).toBe(false)
  })

  it('a link used up meanwhile (another tab) shows the dead-link page', async () => {
    const user = userEvent.setup()
    useLinkApi(setupInfo, () => apiError(404, 'NOT_FOUND', 'This link is invalid.'))
    openLink()
    await user.type(await screen.findByLabelText('New password'), 'a long enough password')
    await user.click(screen.getByRole('button', { name: 'Save and log in' }))
    await findHeading('This link does not work')
    expect(screen.getByRole('link', { name: 'Get a new link' })).toHaveAttribute('href', '/forgot')
  })
})
