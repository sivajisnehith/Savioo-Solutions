// Website import on the Knowledge tab (Phase 5 plan F-1, F-2, F-4) against the MSW backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Knowledge, KnowledgeImport, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { draftBusiness, knowledgeOptions, publishedBrief, staffMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { currentPath, renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const URL = `/businesses/${ID}/knowledge`
const SITE = 'https://shop.example.com/'
const editor: Me = { ...staffMe, permissions: [...staffMe.permissions, 'admin:business:write'] }
const WEBSITE_DRAFT = 'ABOUT THE BUSINESS\nA shop.\n\nPRODUCTS AND SERVICES\nNOT FOUND ON WEBSITE'
const draft: Knowledge = {
  ...publishedBrief,
  id: '77777777-8888-4999-8aaa-bbbbbbbbbbbb',
  version_no: 2,
  status: 'draft',
  content_text: 'ABOUT THE BUSINESS\nMy own words.',
  updated_at: '2026-12-10T08:00:00Z',
  published_at: null,
  published_by: null,
}

function job(fields: Partial<KnowledgeImport>): KnowledgeImport {
  return {
    id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    business_id: ID,
    source_url: SITE,
    status: 'queued',
    pages: [],
    error_code: null,
    error_detail: null,
    extracted_chars: 0,
    draft_chars: 0,
    sections_not_found: [],
    knowledge_version_id: null,
    draft_waiting: false,
    draft_model_id: null,
    created_by: staffMe.user.id,
    created_at: '2026-12-22T10:00:00Z',
    finished_at: null,
    extracted_text: null,
    draft_text: null,
    ...fields,
  }
}

const finishedAt = '2026-12-22T10:00:20Z'

function serve(versions: Knowledge[], latest?: KnowledgeImport, polled?: KnowledgeImport) {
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
    ...(latest
      ? [
          http.get(apiUrl('/admin/businesses/:id/knowledge/imports/latest'), () =>
            HttpResponse.json(latest),
          ),
        ]
      : []),
    ...(polled
      ? [http.get(apiUrl('/admin/knowledge/imports/:id'), () => HttpResponse.json(polled))]
      : []),
  )
}

describe('website import', () => {
  beforeEach(() => serve([]))

  it('a new business imports its site, then opens the draft it made', async () => {
    const user = userEvent.setup()
    const made = {
      ...draft,
      version_no: 1,
      content_text: WEBSITE_DRAFT,
      origin: 'website_import' as const,
    }
    serve(
      [],
      undefined,
      job({
        status: 'succeeded',
        extracted_chars: 4200,
        draft_chars: 80,
        knowledge_version_id: made.id,
        sections_not_found: ['PRODUCTS AND SERVICES'],
        finished_at: finishedAt,
      }),
    )
    const sent: unknown[] = []
    server.use(
      http.post(apiUrl('/admin/businesses/:id/knowledge/imports'), async ({ request }) => {
        sent.push(await request.json())
        serve([made]) // the import writes the business's first draft
        return HttpResponse.json(job({}), { status: 202 })
      }),
    )
    const { router } = renderApp(URL)
    await user.click(await screen.findByRole('button', { name: 'Import from website' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import from website' })
    await user.type(within(dialog).getByLabelText('Website'), 'shop.example.com')
    await user.selectOptions(
      within(dialog).getByLabelText('Model that writes the draft'),
      'OpenAI GPT-oss 120B · $0.18 in / $0.71 out per 1M tokens',
    )
    await expectNoA11yViolations(dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))

    expect(await within(dialog).findByText('The draft is ready.')).toBeInTheDocument()
    expect(
      within(dialog).getByText(/1 section needs your input: PRODUCTS AND SERVICES/),
    ).toBeVisible()
    expect(sent).toEqual([{ url: 'https://shop.example.com', model_id: 'openai.gpt-oss-120b-1:0' }])

    await user.click(within(dialog).getByRole('button', { name: 'Open the draft' }))
    await waitFor(() => expect(currentPath(router)).toBe(`${URL}?version=${made.id}`))
    const notice = await screen.findByText('1 section needs your input')
    expect(notice).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'PRODUCTS AND SERVICES' }))
    const brief = screen.getByLabelText<HTMLTextAreaElement>('Brief')
    expect(brief).toHaveFocus()
    expect(brief.value.slice(brief.selectionStart, brief.selectionEnd)).toBe(
      'PRODUCTS AND SERVICES',
    )
  })

  it('a website draft waits when the business has one, until staff replace it', async () => {
    const user = userEvent.setup()
    const waiting = job({
      status: 'succeeded',
      draft_waiting: true,
      extracted_chars: 4200,
      finished_at: finishedAt,
      draft_text: WEBSITE_DRAFT,
    })
    serve([draft], waiting, waiting)
    const used: Headers[] = []
    server.use(
      http.post(apiUrl('/admin/knowledge/imports/:id/use'), ({ request }) => {
        used.push(request.headers)
        return HttpResponse.json({
          ...draft,
          content_text: WEBSITE_DRAFT,
          origin: 'website_import',
        })
      }),
    )
    renderApp(`${URL}?version=${draft.id}`)
    expect(await screen.findByText('A draft from shop.example.com is waiting.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Review it' }))
    const dialog = await screen.findByRole('dialog', { name: 'Import from website' })
    expect(within(dialog).getByText(/already has a draft \(version 2\)/)).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Replace draft' }))
    await waitFor(() => expect(used).toHaveLength(1))
    expect(used[0]!.get('If-Match')).toBe('"2026-12-10T08:00:00Z"')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('a site with too little text fails, and its text can still go into the draft', async () => {
    const user = userEvent.setup()
    const failed = job({
      status: 'failed',
      error_code: 'EXTRACTION_EMPTY',
      error_detail: 'Very little text was found. The site may show its text only with JavaScript.',
      extracted_chars: 90,
      extracted_text: 'Welcome to the shop',
      finished_at: finishedAt,
    })
    serve([draft], failed, failed)
    renderApp(`${URL}?version=${draft.id}`)
    await user.click(await screen.findByRole('button', { name: 'Import from website' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Website'), SITE)
    server.use(
      http.post(apiUrl('/admin/businesses/:id/knowledge/imports'), () =>
        HttpResponse.json(job({}), { status: 202 }),
      ),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))
    expect(await within(dialog).findByText('Very little text was found.')).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', { name: 'Load the found text into the editor' }),
    )
    // Into the existing draft, unsaved: staff decide whether to save it.
    expect(await screen.findByLabelText('Brief')).toHaveValue('Welcome to the shop')
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled()
  })

  it('checks the address before sending and shows the server’s refusal at the field', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(apiUrl('/admin/businesses/:id/knowledge/imports'), () =>
        apiError(422, 'URL_NOT_ALLOWED', 'This address points inside a private network.'),
      ),
    )
    renderApp(URL)
    await user.click(await screen.findByRole('button', { name: 'Import from website' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))
    expect(within(dialog).getByText('Enter the business’s website address.')).toBeVisible()
    await user.type(within(dialog).getByLabelText('Website'), 'http://shop.example.com')
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))
    expect(within(dialog).getByText('Use the https:// address of the website.')).toBeVisible()
    await user.clear(within(dialog).getByLabelText('Website'))
    await user.type(within(dialog).getByLabelText('Website'), 'https://10.0.0.5')
    await user.click(within(dialog).getByRole('button', { name: 'Start import' }))
    expect(
      await within(dialog).findByText('This address points inside a private network.'),
    ).toBeVisible()
    expect(within(dialog).getByLabelText('Website')).toHaveAttribute('aria-invalid', 'true')
  })
})
