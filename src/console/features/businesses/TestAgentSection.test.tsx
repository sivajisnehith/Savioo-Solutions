// "Test the agent" (Phase 5 plan F-3) against the MSW fake backend.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { AgentPreview, Knowledge, Me } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import {
  agentOptions,
  draftBusiness,
  publishedAgent,
  publishedBrief,
  staffMe,
} from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { renderApp } from '../../test/render-app'

const ID = draftBusiness.id
const URL = `/businesses/${ID}/test`
const editor: Me = { ...staffMe, permissions: [...staffMe.permissions, 'admin:business:write'] }
const draftAgent = {
  ...publishedAgent,
  id: '99999999-8888-4777-8666-555555555555',
  version_no: 2,
  status: 'draft' as const,
  llm_model_id: 'openai.gpt-oss-120b-1:0',
}
const briefDraft: Knowledge = {
  ...publishedBrief,
  id: '77777777-8888-4999-8aaa-bbbbbbbbbbbb',
  version_no: 2,
  status: 'draft',
}
const answer = (fields: Partial<AgentPreview>): AgentPreview => ({
  greeting: 'Namaste, this is Priya from Demo Kirana.',
  reply: null,
  ended: false,
  note: null,
  latency_ms: 0,
  input_tokens: 0,
  output_tokens: 0,
  model: null,
  cost_usd: null,
  ...fields,
})

function serve(me: Me = editor) {
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(me)),
    http.get(apiUrl('/admin/businesses/:id/agent-profiles'), () =>
      HttpResponse.json({ items: [publishedAgent, draftAgent], next_cursor: null }),
    ),
    http.get(apiUrl('/admin/businesses/:id/knowledge'), () =>
      HttpResponse.json({
        items: [publishedBrief, briefDraft].map(({ content_text: _t, ...summary }) => summary),
        next_cursor: null,
      }),
    ),
  )
}

function preview(replies: Response[]) {
  const sent: unknown[] = []
  server.use(
    http.post(apiUrl('/admin/businesses/:id/agent/preview'), async ({ request }) => {
      sent.push(await request.json())
      return replies.shift() ?? HttpResponse.json(answer({}))
    }),
  )
  return sent
}

describe('test the agent', () => {
  it('chats with the draft versions and shows how each reply was made', async () => {
    const user = userEvent.setup()
    serve()
    const sent = preview([
      HttpResponse.json(answer({})),
      HttpResponse.json(
        answer({
          reply: 'Rice is 60 rupees a kilo.',
          latency_ms: 840,
          input_tokens: 2100,
          output_tokens: 18,
          model: agentOptions.llm_model_options[1],
          cost_usd: '0.00039078',
        }),
      ),
    ])
    renderApp(URL)
    expect(
      await screen.findByText(
        'Answers with OpenAI GPT-oss 120B · $0.18 in / $0.71 out per 1M tokens. The cost of each reply shows under it.',
      ),
    ).toBeVisible()
    expect(screen.getByLabelText('Agent')).toHaveValue(draftAgent.id)
    expect(screen.getByLabelText('Knowledge')).toHaveValue(briefDraft.id)
    await user.type(screen.getByLabelText(/Customer’s name/), 'Ravi')
    await user.click(screen.getByRole('button', { name: 'Start the test' }))

    const log = await screen.findByRole('log', { name: 'Test conversation' })
    expect(await within(log).findByText('Namaste, this is Priya from Demo Kirana.')).toBeVisible()
    await user.type(screen.getByLabelText('The customer says'), 'How much is rice?')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await within(log).findByText('Rice is 60 rupees a kilo.')).toBeVisible()
    expect(
      within(log).getByText(
        '0.8 s · 2,100 tokens read, 18 written · $0.00039 · OpenAI GPT-oss 120B',
      ),
    ).toBeVisible()
    expect(sent).toEqual([
      {
        agent_profile_version_id: draftAgent.id,
        knowledge_version_id: briefDraft.id,
        customer_name: 'Ravi',
        messages: [],
      },
      {
        agent_profile_version_id: draftAgent.id,
        knowledge_version_id: briefDraft.id,
        customer_name: 'Ravi',
        messages: [{ role: 'customer', text: 'How much is rice?' }],
      },
    ])
    await expectNoA11yViolations(document.body)
  })

  it('says when a real call would end, and stops taking messages', async () => {
    const user = userEvent.setup()
    serve()
    preview([
      HttpResponse.json(answer({})),
      HttpResponse.json(
        answer({
          reply: 'Goodbye!',
          ended: true,
          note: 'goodbye',
          latency_ms: 300,
          input_tokens: 9,
        }),
      ),
    ])
    renderApp(URL)
    await user.click(await screen.findByRole('button', { name: 'Start the test' }))
    await user.type(await screen.findByLabelText('The customer says'), 'That is all')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByText('The call would end here.')).toBeVisible()
    expect(screen.queryByLabelText('The customer says')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start again' }))
    await waitFor(() => expect(screen.queryByText('Goodbye!')).not.toBeInTheDocument())
  })

  it('keeps the customer’s words when the model does not answer', async () => {
    const user = userEvent.setup()
    serve()
    preview([
      HttpResponse.json(answer({})),
      apiError(503, 'PREVIEW_UNAVAILABLE', 'The model did not answer. Try again in a moment.'),
    ])
    renderApp(URL)
    await user.click(await screen.findByRole('button', { name: 'Start the test' }))
    await user.type(await screen.findByLabelText('The customer says'), 'Open on Sunday?')
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(
      await screen.findByText('The model did not answer. Try again in a moment.', { exact: false }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Edit the last message' }))
    expect(screen.getByLabelText('The customer says')).toHaveValue('Open on Sunday?')
  })

  it('is not offered to staff who cannot edit businesses', async () => {
    serve(staffMe)
    renderApp(URL)
    expect(await screen.findByText("You don't have access to testing this agent.")).toBeVisible()
    const tabs = screen.getByRole('navigation', { name: 'Business sections' })
    expect(within(tabs).queryByRole('link', { name: 'Test the agent' })).not.toBeInTheDocument()
  })
})
