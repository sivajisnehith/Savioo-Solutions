// The agent profile editor (plan F-3) against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import type { AgentProfile, Business, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import {
  agentOptions,
  draftBusiness,
  knowledgeOptions,
  publishedAgent,
  staffMe,
} from '../../test/msw/fixtures'
import { apiUrl, server } from '../../test/msw/server'
import { currentPath, renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const URL = `/businesses/${ID}/agent`
const editor: Me = {
  ...staffMe,
  permissions: [...staffMe.permissions, 'admin:business:write', 'admin:config:publish'],
}
const draft: AgentProfile = {
  ...publishedAgent,
  id: '66666666-7777-4888-8999-000000000000',
  version_no: 2,
  status: 'draft',
  greeting_template: 'Hello {customer_name}, {agent_name} here from {business_name}.',
  published_at: null,
  published_by: null,
  updated_at: '2026-12-10T08:00:00Z',
}

function serve(versions: AgentProfile[], business: Business = draftBusiness) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(editor)),
    http.get(apiUrl('/admin/businesses/:id'), () => HttpResponse.json(business)),
    http.get(apiUrl('/admin/agent-options'), () => HttpResponse.json(agentOptions)),
    http.get(apiUrl('/admin/businesses/:id/agent-profiles'), () =>
      HttpResponse.json({ items: versions, next_cursor: null }),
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

describe('agent profile editor', () => {
  beforeEach(() => serve([]))

  it('first draft: placeholders go in at the cursor, with a live preview', async () => {
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/agent-profiles', () =>
      HttpResponse.json({ ...draft, version_no: 1 }, { status: 201 }),
    )
    renderApp(URL)
    await user.type(await screen.findByLabelText('Agent name'), 'Priya')
    const greeting = screen.getByLabelText<HTMLTextAreaElement>('Greeting')
    await user.type(greeting, 'Namaste , welcome.')
    greeting.setSelectionRange(8, 8)
    await user.click(screen.getByRole('button', { name: 'Insert {customer_name}' }))
    // Insertion restores focus on the next frame, before we type in the closing line.
    await waitFor(() => expect(greeting).toHaveFocus())
    expect(greeting.selectionStart).toBe('Namaste {customer_name}'.length)
    expect(greeting.selectionEnd).toBe(greeting.selectionStart)
    expect(greeting).toHaveValue('Namaste {customer_name}, welcome.')
    expect(screen.getByText('Namaste Asha, welcome.')).toBeInTheDocument()
    expect(screen.getByText('33 / 300')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Closing line'), 'Goodbye.')
    await user.type(screen.getByLabelText('Instructions'), 'Be brief.')
    await user.selectOptions(screen.getByLabelText('Voice'), 'priya (bulbul:v3)')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({
      agent_name: 'Priya',
      greeting_template: 'Namaste {customer_name}, welcome.',
      closing_text: 'Goodbye.',
      system_instructions: 'Be brief.',
      default_language: 'hi-IN',
      language_policy: 'match_customer',
      tts_model: 'bulbul:v3',
      tts_speaker: 'priya',
      llm_model_id: 'apac.amazon.nova-pro-v1:0',
      max_turns: 20,
      call_type: 'enquiry',
    })
    expect(seen[0]!.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/)
    await expectNoA11yViolations(document.body)
  })

  it('refuses a placeholder that does not exist, before sending', async () => {
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/agent-profiles', () =>
      HttpResponse.json(draft),
    )
    renderApp(URL)
    await user.type(await screen.findByLabelText('Agent name'), 'Priya')
    await user.type(screen.getByLabelText('Greeting'), 'Hi {{name}')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    expect(await screen.findByText(/\{name\} is not a placeholder/)).toBeInTheDocument()
    expect(seen).toHaveLength(0)
  })

  it('a draft saves with If-Match; publishing shows what changes, then continues', async () => {
    serve([draft, publishedAgent])
    server.use(
      http.get(apiUrl('/admin/knowledge-options'), () => HttpResponse.json(knowledgeOptions)),
      http.get(apiUrl(`/admin/businesses/${ID}/knowledge`), () =>
        HttpResponse.json({ items: [], next_cursor: null }),
      ),
    )
    const user = userEvent.setup()
    const saved = record('patch', '/admin/agent-profiles/:id', () =>
      HttpResponse.json({ ...draft, max_turns: 30, updated_at: '2026-12-10T09:00:00Z' }),
    )
    const published = record('post', '/admin/agent-profiles/:id/publish', () =>
      HttpResponse.json({ ...draft, status: 'published' }),
    )
    const { router } = renderApp(URL)
    expect(await screen.findByRole('link', { name: 'Version 2' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    const turns = screen.getByLabelText('Most replies per call')
    await user.clear(turns)
    await user.type(turns, '30')

    await user.click(screen.getByRole('button', { name: 'Publish' }))
    expect(screen.getByText('Save the draft before publishing.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save draft' }))
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]!.headers.get('If-Match')).toBe(`"${draft.updated_at}"`)
    expect(await screen.findByText('Draft saved')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Publish' }))
    const dialog = await screen.findByRole('dialog', { name: 'Publish version 2 of the agent?' })
    const table = within(dialog).getByRole('table', { name: 'What changes' })
    expect(within(table).getByRole('cell', { name: 'Greeting' })).toBeInTheDocument()
    expect(within(table).getByText(publishedAgent.greeting_template)).toBeInTheDocument()
    expect(within(table).queryByRole('cell', { name: 'Voice' })).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(currentPath(router)).toBe(`/businesses/${ID}/knowledge`))
    // The wizard's next step, for a business with no brief yet: import or write it.
    expect(await screen.findByRole('button', { name: 'Write it myself' })).toBeInTheDocument()
    expect(published[0]!.headers.get('If-Match')).toBe('"2026-12-10T09:00:00Z"')
  })

  it('a published version is read only and can start a new draft', async () => {
    serve([publishedAgent])
    const user = userEvent.setup()
    const seen = record('post', '/admin/businesses/:id/agent-profiles', () =>
      HttpResponse.json(draft, { status: 201 }),
    )
    renderApp(URL)
    expect(await screen.findByLabelText('Agent name')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create new draft from this' }))
    await waitFor(() => expect(seen).toHaveLength(1))
    expect(seen[0]!.body).toEqual({ copy_from_version_id: publishedAgent.id })
  })

  it('with a draft open elsewhere, a published version points to it', async () => {
    serve([draft, publishedAgent])
    renderApp(`${URL}?version=${publishedAgent.id}`)
    expect(await screen.findByText('Version 2 is a draft.')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Create new draft from this' }),
    ).not.toBeInTheDocument()
  })
})
