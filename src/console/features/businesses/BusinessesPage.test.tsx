import { http, HttpResponse } from 'msw'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { BusinessPage, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { business, businessPage, staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, findHeading, renderApp } from '../../test/render-app'

const writer: Me = { ...staffMe, permissions: [...staffMe.permissions, 'admin:business:write'] }

/** Serves pages by cursor and records the query strings asked for. */
function serveBusinesses(pages: Record<string, BusinessPage>) {
  const asked: string[] = []
  server.use(
    http.get(apiUrl('/admin/businesses'), ({ request }) => {
      const url = new URL(request.url)
      asked.push(url.search)
      return HttpResponse.json(pages[url.searchParams.get('cursor') ?? ''] ?? pages[''])
    }),
  )
  return asked
}

const rows = () =>
  within(screen.getByRole('table', { name: 'Businesses' }))
    .getAllByRole('row')
    .slice(1)

describe('businesses list', () => {
  it('shows name, code, status, owner and date, and links to the business', async () => {
    renderApp('/businesses')
    await findHeading('Businesses')
    await screen.findByRole('link', { name: 'Example Kirana' })
    const cells = within(rows()[0]!).getAllByRole('cell')
    expect(cells[1]).toHaveTextContent('BIZ-7K3QF9')
    expect(cells[2]).toHaveTextContent('Active')
    expect(cells[3]).toHaveTextContent('Example Owner')
    expect(cells[4]).toHaveTextContent('9 Dec 2026')
    expect(screen.getByRole('link', { name: 'Example Kirana' })).toHaveAttribute(
      'href',
      `/businesses/${business.id}`,
    )
    await expectNoA11yViolations(document.body)
  })

  it('says when no owner is set yet', async () => {
    serveBusinesses({ '': { items: [business], next_cursor: null } })
    renderApp('/businesses')
    await screen.findByRole('link', { name: 'Example Kirana' })
    expect(within(rows()[0]!).getAllByRole('cell')[3]).toHaveTextContent('Not set')
    expect(within(rows()[0]!).getAllByRole('cell')[2]).toHaveTextContent('Draft')
  })

  it('filters by status and searches through the URL', async () => {
    const user = userEvent.setup()
    const asked = serveBusinesses({ '': businessPage })
    const { router } = renderApp('/businesses')
    await screen.findByRole('table')
    await user.selectOptions(screen.getByLabelText('Status'), 'In review')
    expect(currentPath(router)).toBe('/businesses?status=pending_review')
    await user.type(screen.getByRole('searchbox', { name: 'Search' }), '  kirana {Enter}')
    expect(currentPath(router)).toBe('/businesses?status=pending_review&q=kirana')
    await screen.findByRole('table')
    expect(asked.at(-1)).toBe('?status=pending_review&q=kirana&limit=50')
  })

  it('pages older and back newer with the server cursor', async () => {
    const user = userEvent.setup()
    serveBusinesses({
      '': { items: [{ ...business, display_name: 'Newest' }], next_cursor: 'Yzox' },
      Yzox: { items: [{ ...business, display_name: 'Oldest' }], next_cursor: null },
    })
    const { router } = renderApp('/businesses')
    await screen.findByRole('link', { name: 'Newest' })
    await user.click(screen.getByRole('button', { name: 'Older' }))
    await screen.findByRole('link', { name: 'Oldest' })
    expect(currentPath(router)).toBe('/businesses?cursor=Yzox')
    await user.click(screen.getByRole('button', { name: 'Newer' }))
    await screen.findByRole('link', { name: 'Newest' })
    expect(currentPath(router)).toBe('/businesses')
  })

  it('offers "New business" only to staff who may create one', async () => {
    renderApp('/businesses')
    await screen.findByRole('table')
    expect(screen.queryByRole('link', { name: 'New business' })).not.toBeInTheDocument()

    server.use(http.get(apiUrl('/me'), () => HttpResponse.json(writer)))
    renderApp('/businesses')
    expect(await screen.findByRole('link', { name: 'New business' })).toHaveAttribute(
      'href',
      '/businesses/new',
    )
  })

  it('first use: explains the page and offers to create one', async () => {
    server.use(http.get(apiUrl('/me'), () => HttpResponse.json(writer)))
    serveBusinesses({ '': { items: [], next_cursor: null } })
    renderApp('/businesses')
    expect(await screen.findByText('No businesses yet')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'New business' })).toHaveLength(2)
  })

  it('filters that match nothing offer to clear them', async () => {
    const user = userEvent.setup()
    serveBusinesses({ '': { items: [], next_cursor: null } })
    const { router } = renderApp('/businesses?status=suspended&q=zzz')
    await user.click(await screen.findByRole('button', { name: 'Clear filters' }))
    expect(currentPath(router)).toBe('/businesses')
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('')
  })

  it('an error says what failed, with a reference and a retry', async () => {
    const user = userEvent.setup()
    let broken = true
    server.use(
      http.get(apiUrl('/admin/businesses'), () =>
        broken
          ? apiError(500, 'INTERNAL', 'Something went wrong.')
          : HttpResponse.json(businessPage),
      ),
    )
    renderApp('/businesses')
    const alert = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alert).toHaveTextContent('Reference: req-test-0001')
    broken = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: 'Example Kirana' })).toBeInTheDocument()
  })

  it('without access says so', async () => {
    server.use(
      http.get(apiUrl('/admin/businesses'), () => apiError(403, 'FORBIDDEN', 'Not allowed.')),
    )
    renderApp('/businesses')
    expect(await screen.findByText("You don't have access to businesses.")).toBeInTheDocument()
  })
})
