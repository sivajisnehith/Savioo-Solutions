import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Me } from '../api/types'
import { staffMe } from '../test/msw/fixtures'
import { apiError, apiUrl, server } from '../test/msw/server'
import { expectNoA11yViolations } from '../test/a11y'
import { currentPath, findHeading, renderApp } from '../test/render-app'

const support: Me = {
  ...staffMe,
  user: { ...staffMe.user, display_name: 'Support Person', staff_role: 'support' },
  permissions: ['admin:audit:read', 'admin:business:read', 'admin:calls:read'],
}
const platformAdmin: Me = {
  ...staffMe,
  user: { ...staffMe.user, staff_role: 'platform_admin' },
  permissions: [...support.permissions, 'admin:system:flags', 'admin:business:write'],
}

function signedInAs(me: Me) {
  server.use(http.get(apiUrl('/me'), () => HttpResponse.json(me)))
}

describe('route guards', () => {
  it('not logged in: goes to login and remembers where it was going', async () => {
    server.use(http.get(apiUrl('/me'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')))
    const { router } = renderApp('/audit?action=auth.login')
    await findHeading('Log in')
    expect(currentPath(router)).toBe('/login?next=%2Faudit%3Faction%3Dauth.login')
    // A first visit is not an "ended session": no message.
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('a session that ends while working returns to login with a message', async () => {
    signedInAs(support)
    server.use(
      http.get(apiUrl('/admin/audit'), () => apiError(401, 'UNAUTHENTICATED', 'Please log in.')),
    )
    const { router, queryClient } = renderApp('/audit')
    await findHeading('Log in')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Your session ended. Log in again to continue.',
    )
    expect(currentPath(router)).toBe('/login?reason=expired&next=%2Faudit')
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
  })

  it('a page the role may not open shows no-access, not the page', async () => {
    signedInAs(support)
    renderApp('/system')
    expect(await screen.findByText("You don't have access to system settings.")).toBeInTheDocument()
  })

  it('the home address opens the businesses list', async () => {
    signedInAs(support)
    const { router } = renderApp('/')
    await findHeading('Businesses')
    expect(currentPath(router)).toBe('/businesses')
  })

  it('an unknown address says so inside the shell', async () => {
    signedInAs(support)
    renderApp('/nowhere')
    await findHeading('Page not found')
    expect(screen.getByRole('link', { name: 'Go to businesses' })).toBeInTheDocument()
  })
})

describe('admin shell', () => {
  it('shows only the sections the role can open, and marks the current one', async () => {
    signedInAs(support)
    renderApp('/audit')
    await findHeading('Audit log')
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0]!
    expect(
      within(nav)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Businesses', 'Calls', 'Billing', 'Audit log'])
    expect(within(nav).getByRole('link', { name: 'Audit log' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('platform admins also see System', async () => {
    signedInAs(platformAdmin)
    renderApp('/audit')
    await findHeading('Audit log')
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0]!
    expect(within(nav).getByRole('link', { name: 'System' })).toBeInTheDocument()
  })

  it('moves focus to the new page title and names the tab', async () => {
    const user = userEvent.setup()
    signedInAs(support)
    renderApp('/audit')
    await findHeading('Audit log')
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0]!
    await user.click(within(nav).getByRole('link', { name: 'Calls' }))
    expect(await findHeading('Calls')).toHaveFocus()
    expect(document.title).toBe('Calls · Vaani admin')
  })

  it('the user menu shows who is logged in and logs out', async () => {
    const user = userEvent.setup()
    let loggedOut = false
    signedInAs(support)
    server.use(
      http.post(apiUrl('/auth/logout'), () => {
        loggedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { router, queryClient } = renderApp('/audit')
    await findHeading('Audit log')
    await user.click(screen.getByRole('button', { name: /Support Person/ }))
    const menu = await screen.findByRole('menu')
    expect(menu).toHaveTextContent('Support')
    expect(menu).toHaveTextContent('admin@example.test')
    await user.click(within(menu).getByRole('menuitem', { name: 'Log out' }))

    await findHeading('Log in')
    expect(loggedOut).toBe(true)
    expect(currentPath(router)).toBe('/login?reason=logged-out')
    expect(screen.getByRole('status')).toHaveTextContent('You have logged out.')
    expect(queryClient.getQueryData(['session', 'me'])).toBeUndefined()
  })

  it('switches the theme from the user menu', async () => {
    const user = userEvent.setup()
    signedInAs(support)
    renderApp('/audit')
    await findHeading('Audit log')
    await user.click(screen.getByRole('button', { name: /Support Person/ }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem('vaani.theme')).toBe('dark')
    localStorage.clear()
  })

  it('has no accessibility violations', async () => {
    signedInAs(support)
    renderApp('/audit')
    await screen.findByRole('table', { name: 'Audit log entries' })
    await expectNoA11yViolations(document.body)
  })
})
