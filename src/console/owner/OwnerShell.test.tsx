// The owner app's frame and Account page (Phase 3 step F-2).
import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { Me } from '../api/types'
import { ownerAccount, ownerMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { currentPath, findHeading, renderOwnerApp } from '../test/render-app'

afterEach(() => window.history.replaceState(null, '', '/'))

const SECOND = {
  id: '5a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
  code: 'BIZ-P3R8ZT',
  display_name: 'Ravi Tiffins',
  status: 'active',
}

function loggedIn(me: Me = ownerMe, account = ownerAccount) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(me)),
    http.get(apiUrl('/me/account'), () => HttpResponse.json(account)),
  )
}

/** The app's header (the first on the page; each page has its own inside main). */
function shellHeader(): HTMLElement {
  return document.body.querySelector('header')!
}

function mainNav() {
  return screen.getByRole('navigation', { name: 'Main' })
}

describe('owner shell', () => {
  it('names the business and moves between Call, History and Account', async () => {
    const user = userEvent.setup()
    loggedIn()
    const { router } = renderOwnerApp('/')
    await findHeading('Call a customer')
    expect(document.title).toBe('Call a customer · Vaani')
    expect(shellHeader()).toHaveTextContent('Demo Kirana')
    const nav = mainNav()
    expect(within(nav).getByRole('link', { name: 'Call' })).toHaveAttribute('aria-current', 'page')
    await expectNoA11yViolations(document.body)

    await user.click(within(nav).getByRole('link', { name: 'History' }))
    await findHeading('Call history')
    expect(currentPath(router)).toBe('/history')
    expect(within(nav).getByRole('link', { name: 'History' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Call' })).not.toHaveAttribute('aria-current')

    await user.click(within(nav).getByRole('link', { name: 'Account' }))
    await findHeading('Account')
    expect(currentPath(router)).toBe('/account')
  })

  it('says so when the owner has no business to work on', async () => {
    loggedIn({ ...ownerMe, businesses: [], active_business_id: null })
    renderOwnerApp('/')
    await findHeading('Call a customer')
    expect(
      screen.getByText('Your account is not linked to a business. Ask your Savioo contact.'),
    ).toBeInTheDocument()
  })

  it('an unknown page inside the app is not found', async () => {
    loggedIn()
    const { router } = renderOwnerApp('/nowhere')
    await findHeading('Page not found')
    expect(currentPath(router)).toBe('/nowhere')
  })
})

describe('account page', () => {
  it('shows the business, the owner and how they log in', async () => {
    loggedIn()
    renderOwnerApp('/account')
    await findHeading('Account')
    expect(document.title).toBe('Account · Vaani')
    const business = screen.getByRole('region', { name: 'Business' })
    expect(within(business).getByText('Demo Kirana')).toBeInTheDocument()
    expect(within(business).getByText('BIZ-K7Q2MX')).toBeInTheDocument()
    const details = await screen.findByRole('region', { name: 'Your details' })
    expect(within(details).getByText('+91 98765 43210')).toBeInTheDocument()
    expect(within(details).getByText('ravi@example.test')).toBeInTheDocument()
    const login = screen.getByRole('region', { name: 'How you log in' })
    expect(within(login).getByText('Set')).toBeInTheDocument()
    expect(within(login).getByText(/^Not linked/)).toBeInTheDocument()
    // One business: nothing to switch.
    expect(screen.queryByRole('button', { name: 'Switch business' })).not.toBeInTheDocument()
    await expectNoA11yViolations(document.body)
  })

  it('changes the password with the current one, then clears the form', async () => {
    const user = userEvent.setup()
    loggedIn()
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/me/password'), async ({ request }) => {
        bodies.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderOwnerApp('/account')
    await screen.findByRole('region', { name: 'Change password' })
    const current = screen.getByLabelText('Current password')
    const next = screen.getByLabelText('New password')
    expect(current).toHaveAttribute('autocomplete', 'current-password')
    expect(next).toHaveAttribute('autocomplete', 'new-password')

    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Enter your current password.')).toBeInTheDocument()
    expect(screen.getByText('Use at least 10 characters.')).toBeInTheDocument()
    expect(bodies).toEqual([])

    await user.type(current, 'the old password')
    await user.type(next, 'a brand new password')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('Password changed')).toBeInTheDocument()
    expect(screen.getByText('Your other devices are logged out.')).toBeInTheDocument()
    expect(bodies).toEqual([
      { current_password: 'the old password', new_password: 'a brand new password' },
    ])
    expect(current).toHaveValue('')
    expect(next).toHaveValue('')
  })

  it('a wrong current password is shown on that field', async () => {
    const user = userEvent.setup()
    loggedIn()
    server.use(
      http.post(apiUrl('/me/password'), () =>
        apiError(422, 'VALIDATION_FAILED', 'That is not your current password.', {
          fields: { current_password: 'That is not your current password.' },
        }),
      ),
    )
    renderOwnerApp('/account')
    await screen.findByRole('region', { name: 'Change password' })
    await user.type(screen.getByLabelText('Current password'), 'not it at all')
    await user.type(screen.getByLabelText('New password'), 'a brand new password')
    await user.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText('That is not your current password.')).toBeInTheDocument()
    expect(screen.getByLabelText('Current password')).toHaveFocus()
    expect(screen.getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true')
  })

  it('an owner who only used Google sets a first password without a current one', async () => {
    const user = userEvent.setup()
    loggedIn(ownerMe, { ...ownerAccount, password_set: false, google_linked: true })
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/me/password'), async ({ request }) => {
        bodies.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderOwnerApp('/account')
    await screen.findByRole('region', { name: 'Set a password' })
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('New password'), 'my first password')
    await user.click(screen.getByRole('button', { name: 'Set password' }))
    expect(await screen.findByText('Password set')).toBeInTheDocument()
    expect(bodies).toEqual([{ current_password: null, new_password: 'my first password' }])
  })

  it('an owner of two businesses switches to the other one', async () => {
    const user = userEvent.setup()
    const two: Me = { ...ownerMe, businesses: [...ownerMe.businesses, SECOND] }
    loggedIn(two)
    const bodies: unknown[] = []
    server.use(
      http.put(apiUrl('/me/business'), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ ...two, active_business_id: SECOND.id })
      }),
    )
    renderOwnerApp('/account')
    await findHeading('Account')
    const switchButton = screen.getByRole('button', { name: 'Switch business' })
    expect(switchButton).toBeDisabled() // already working on it
    await user.selectOptions(screen.getByLabelText('Work on'), 'Ravi Tiffins')
    await user.click(switchButton)
    expect(await screen.findByText('Now working on Ravi Tiffins')).toBeInTheDocument()
    expect(bodies).toEqual([{ business_id: SECOND.id }])
    expect(shellHeader()).toHaveTextContent('Ravi Tiffins')
  })

  it('when the details cannot be loaded, the rest of the page still works', async () => {
    loggedIn()
    server.use(
      http.get(apiUrl('/me/account'), () =>
        apiError(503, 'SERVICE_UNAVAILABLE', 'Try again in a minute.'),
      ),
    )
    renderOwnerApp('/account')
    expect(await screen.findByText('This could not be loaded')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })
})
