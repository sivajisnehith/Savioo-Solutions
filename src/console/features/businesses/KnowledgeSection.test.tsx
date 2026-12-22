// The knowledge editor (plan F-4) against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Knowledge, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, knowledgeOptions, publishedBrief, staffMe } from '../../test/msw/fixtures'
import { apiUrl, server } from '../../test/msw/server'
import { currentPath, renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const URL = `/businesses/${ID}/knowledge`
const editor: Me = {
  ...staffMe,
  permissions: [...staffMe.permissions, 'admin:business:write', 'admin:config:publish'],
}
const draft: Knowledge = {
  ...publishedBrief,
  id: '77777777-8888-4999-8aaa-bbbbbbbbbbbb',
  version_no: 2,
  status: 'draft',
  content_text: 'ABOUT THE BUSINESS\nA kirana in Indiranagar.\n\nTIMINGS\n8 to 10, every day.',
  published_at: null,
  published_by: null,
  updated_at: '2026-12-10T08:00:00Z',
}

function serve(versions: Knowledge[]) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(editor)),
    http.get(apiUrl('/admin/knowledge-options'), () => HttpResponse.json(knowledgeOptions)),
    http.get(apiUrl('/admin/businesses/:id/knowledge'), () =>
      HttpResponse.json({
        items: versions.map(({ content_text: _text, ...summary }) => summary),
        next_cursor: null,
      }),
    ),
    http.get(apiUrl('/admin/knowledge/:id'), ({ params }) =>
      HttpResponse.json(versions.find((v) => v.id === params.id)),
    ),
  )
}

type Seen = { body: unknown; headers: Headers }
function record(method: 'post' | 'patch', path: string, reply: () => Response): Seen[] {
  const seen: Seen[] = []
  server.use(
    http[method](apiUrl(path), async ({ request }) => {
      const text = await request.text()
      seen.push({ body: text ? JSON.parse(text) : undefined, headers: request.headers })
      return reply()
    }),
  )
  return seen
}

describe('knowledge editor', () => {
  beforeEach(() => serve([]))

  it('starts from the headings and creates the first draft once', async () => {
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/knowledge', () =>
      HttpResponse.json({ ...draft, version_no: 1 }, { status: 201 }),
    )
    renderApp(URL)
    // A new business chooses first: import from the website, or write it by hand.
    await user.click(await screen.findByRole('button', { name: 'Write it myself' }))
    const brief = await screen.findByLabelText('Brief')
    expect(brief).toHaveValue(knowledgeOptions.template)
    await user.click(brief)
    await user.paste('Fresh vegetables daily.')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({
      content_text: knowledgeOptions.template + 'Fresh vegetables daily.',
    })
    expect(seen[0]!.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    await expectNoA11yViolations(document.body)
  })

  it('warns near the limit and says when it is too long to publish', async () => {
    serve([draft])
    const user = userEvent.setup()
    renderApp(URL)
    const brief = await screen.findByLabelText('Brief')
    await user.clear(brief)
    await user.click(brief)
    await user.paste('x'.repeat(22_000))
    expect(
      screen.getByText(/22,000 \/ 24,000 characters: close to the limit\./),
    ).toBeInTheDocument()
    await user.paste('x'.repeat(2_001))
    expect(screen.getByText(/24,001 \/ 24,000 characters: too long to publish/)).toBeInTheDocument()
  })

  it('publishing compares the brief heading by heading, then continues', async () => {
    serve([draft, publishedBrief])
    const user = userEvent.setup()
    const seen = record('post', '/admin/knowledge/:id/publish', () =>
      HttpResponse.json({ ...draft, status: 'published' }),
    )
    const { router } = renderApp(URL)
    await screen.findByLabelText('Brief')
    await user.click(screen.getByRole('button', { name: 'Publish' }))
    const dialog = await screen.findByRole('dialog', { name: 'Publish version 2 of the brief?' })
    const table = await within(dialog).findByRole('table', { name: 'What changes' })
    expect(within(table).getByRole('cell', { name: 'TIMINGS' })).toBeInTheDocument()
    expect(
      within(table).queryByRole('cell', { name: 'ABOUT THE BUSINESS' }),
    ).not.toBeInTheDocument()
    expect(within(table).getByText('8 to 10, every day.')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/telephony`))
    expect(seen[0]!.headers.get('If-Match')).toBe(`"${draft.updated_at}"`)
  })

  it('a published brief is read only and can start a new draft', async () => {
    serve([publishedBrief])
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/knowledge', () =>
      HttpResponse.json(draft, { status: 201 }),
    )
    renderApp(URL)
    expect(await screen.findByLabelText('Brief')).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Create new draft from this' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ copy_from_version_id: publishedBrief.id })
  })
})
