import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AuditEntry, AuditPage } from '../../api/types'
import { auditPage } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

const first = auditPage.items[0]!
const entry = (id: number, action: AuditEntry['action']): AuditEntry => ({
  ...first,
  id,
  action,
  request_id: `req-${id}`,
})

/** Serves pages by cursor and records the query strings asked for. */
function serveAudit(pages: Record<string, AuditPage>) {
  const asked: string[] = []
  server.use(
    http.get(apiUrl('/admin/audit'), ({ request }) => {
      const url = new URL(request.url)
      asked.push(url.search)
      return HttpResponse.json(pages[url.searchParams.get('cursor') ?? ''] ?? pages[''])
    }),
  )
  return asked
}

const rows = () =>
  within(screen.getByRole('table', { name: 'Audit log entries' }))
    .getAllByRole('row')
    .slice(1)

describe('audit page', () => {
  it('lists entries in words people read, with time in IST', async () => {
    renderApp('/audit')
    await findHeading('Audit log')
    const [row] = await screen.findAllByRole('row').then(() => rows())
    const cells = within(row!).getAllByRole('cell')
    expect(cells[0]).toHaveTextContent('9 Dec 2026, 17:31:00 IST')
    expect(cells[1]).toHaveTextContent('Example Admin')
    expect(cells[1]).toHaveTextContent('Staff')
    expect(cells[2]).toHaveTextContent('Logged in')
    expect(cells[4]).toHaveTextContent('203.0.113.7')
    expect(
      within(cells[5]!).getByRole('button', { name: 'Copy reference req-example-0002' }),
    ).toBeInTheDocument()
  })

  it('filters by action through the URL and starts again from the newest', async () => {
    const user = userEvent.setup()
    const asked = serveAudit({ '': auditPage })
    const { router } = renderApp('/audit')
    await screen.findByRole('table')
    await user.selectOptions(screen.getByLabelText('Action'), 'Locked out after failed logins')
    await screen.findByRole('table')
    expect(currentPath(router)).toBe('/audit?action=auth.lockout')
    expect(asked.at(-1)).toBe('?action=auth.lockout&limit=50')
  })

  it('pages older and back newer with the server cursor', async () => {
    const user = userEvent.setup()
    const asked = serveAudit({
      '': { items: [entry(3, 'auth.login')], next_cursor: 'YToy' },
      YToy: { items: [entry(2, 'auth.logout')], next_cursor: null },
    })
    const { router } = renderApp('/audit')
    await screen.findByRole('cell', { name: 'Logged in' })
    expect(screen.getByRole('button', { name: 'Newer' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Older' }))
    await screen.findByRole('cell', { name: 'Logged out' })
    expect(currentPath(router)).toBe('/audit?cursor=YToy')
    expect(screen.getByRole('button', { name: 'Older' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Newer' }))
    await screen.findByRole('cell', { name: 'Logged in' })
    expect(currentPath(router)).toBe('/audit')
    expect(asked).toEqual(['?limit=50', '?cursor=YToy&limit=50'])
  })

  it('first use: explains what will appear', async () => {
    serveAudit({ '': { items: [], next_cursor: null } })
    renderApp('/audit')
    expect(await screen.findByText('No audit entries yet')).toBeInTheDocument()
  })

  it('a filter with no matches offers to clear it', async () => {
    const user = userEvent.setup()
    serveAudit({ '': { items: [], next_cursor: null } })
    const { router } = renderApp('/audit?action=staff.create')
    expect(await screen.findByText('No entries match these filters.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(currentPath(router)).toBe('/audit')
  })

  it('an unknown action in the URL is ignored, not sent', async () => {
    const asked = serveAudit({ '': auditPage })
    renderApp('/audit?action=drop-tables')
    await screen.findByRole('table')
    expect(asked).toEqual(['?limit=50'])
    expect(screen.getByLabelText('Action')).toHaveValue('')
  })

  it('a failure shows the reference and a retry that works', async () => {
    const user = userEvent.setup()
    let fail = true
    server.use(
      http.get(apiUrl('/admin/audit'), () =>
        fail ? apiError(500, 'INTERNAL', 'Something went wrong.') : HttpResponse.json(auditPage),
      ),
    )
    renderApp('/audit')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong.')
    expect(alert).toHaveTextContent('Reference: req-test-0001')
    fail = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('table')).toBeInTheDocument()
  })

  it('a 403 from the server shows no-access', async () => {
    server.use(http.get(apiUrl('/admin/audit'), () => apiError(403, 'FORBIDDEN', 'No.')))
    renderApp('/audit')
    expect(await screen.findByText("You don't have access to the audit log.")).toBeInTheDocument()
  })
})
