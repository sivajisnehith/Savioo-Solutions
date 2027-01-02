// Choosing the agent's voice, against a pretend server.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AgentVoice } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { ownerMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { findHeading, renderOwnerApp } from '../../test/render-app'

const agent: AgentVoice = {
  agent_name: 'Bhavani',
  current: 'bhavani',
  voices: [
    { id: 'bhavani', name: 'Bhavani', gender: 'female' },
    { id: 'sindhu', name: 'Sindhu', gender: 'female' },
    { id: 'pavan', name: 'Pavan', gender: 'male' },
  ],
}

let sent: unknown[]
const play = vi.fn<(this: HTMLMediaElement) => Promise<void>>()
const pause = vi.fn<() => void>()

function serveVoice(voice: AgentVoice) {
  server.use(http.get(apiUrl('/agent/voice'), () => HttpResponse.json(voice)))
}

beforeEach(() => {
  sent = []
  play.mockReset().mockResolvedValue()
  pause.mockReset()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause)
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.put(apiUrl('/agent/voice'), async ({ request }) => {
      const body = (await request.json()) as { voice_id: string }
      sent.push(body)
      return HttpResponse.json({ ...agent, current: body.voice_id })
    }),
  )
  serveVoice(agent)
})
afterEach(() => {
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

async function open() {
  renderOwnerApp('/voice')
  await findHeading('Voice')
  await screen.findByRole('heading', { name: 'Sindhu' })
  return userEvent.setup()
}

const card = (name: string) => screen.getByRole('heading', { name }).closest('li')!

describe('choosing a voice', () => {
  it('shows which voice calls use now', async () => {
    await open()
    expect(within(card('Bhavani')).getByText('Used on your calls')).toBeVisible()
    expect(screen.queryByRole('button', { name: "Use Bhavani's voice" })).toBeNull()
    expect(within(card('Pavan')).getByText('Male voice')).toBeVisible()
    await expectNoA11yViolations(document.body)
  })

  it('plays one sample at a time and stops it', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Play Sindhu' }))
    expect(play.mock.contexts[0]).toHaveAttribute('src', '/savioo/voices/agent/sindhu.wav')
    await user.click(screen.getByRole('button', { name: 'Play Pavan' }))
    expect(pause).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Play Sindhu' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Stop Pavan' }))
    expect(pause).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('button', { name: 'Play Pavan' })).toBeVisible()
  })

  it('says so when a sample cannot be played', async () => {
    play.mockRejectedValueOnce(new DOMException('no file', 'NotSupportedError'))
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Play Sindhu' }))
    expect(await within(card('Sindhu')).findByRole('alert')).toHaveTextContent(
      'could not be played',
    )
    expect(screen.getByRole('button', { name: 'Play Sindhu' })).toBeVisible()
  })

  it('uses a voice and, as suggested, its name', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: "Use Pavan's voice" }))
    const dialog = await screen.findByRole('alertdialog', { name: "Use Pavan's voice?" })
    expect(within(dialog).getByRole('checkbox', { name: /from Bhavani to Pavan/ })).toBeChecked()
    await expectNoA11yViolations(document.body)
    await user.click(within(dialog).getByRole('button', { name: 'Use this voice' }))
    await waitFor(() => expect(within(card('Pavan')).getByText('Used on your calls')).toBeVisible())
    expect(sent).toEqual([{ voice_id: 'pavan', rename_agent: true }])
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it("keeps the business's own name unless asked", async () => {
    serveVoice({ ...agent, agent_name: 'Savioo Assistant' })
    const user = await open()
    await user.click(screen.getByRole('button', { name: "Use Sindhu's voice" }))
    expect(await screen.findByRole('checkbox')).not.toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Use this voice' }))
    await waitFor(() => expect(sent).toEqual([{ voice_id: 'sindhu', rename_agent: false }]))
  })

  it('keeps the dialog open with the reason when it fails', async () => {
    server.use(
      http.put(apiUrl('/agent/voice'), () =>
        apiError(409, 'INVALID_STATE', 'This voice is not available for your agent.'),
      ),
    )
    const user = await open()
    await user.click(screen.getByRole('button', { name: "Use Sindhu's voice" }))
    await user.click(await screen.findByRole('button', { name: 'Use this voice' }))
    expect(
      await within(screen.getByRole('alertdialog')).findByText(
        'This voice is not available for your agent.',
      ),
    ).toBeVisible()
  })
})

describe('when a voice cannot be chosen', () => {
  const unavailable = 'You cannot change the voice here yet.'

  it('says so for an agent without voices on offer', async () => {
    serveVoice({ agent_name: 'Asha', current: null, voices: [] })
    renderOwnerApp('/voice')
    expect(await screen.findByText(unavailable)).toBeVisible()
  })

  it('says so on a server from before this page', async () => {
    server.use(http.get(apiUrl('/agent/voice'), () => apiError(404, 'NOT_FOUND', 'Not found.')))
    renderOwnerApp('/voice')
    expect(await screen.findByText(unavailable)).toBeVisible()
  })

  it('offers to try again when it cannot be loaded', async () => {
    server.use(http.get(apiUrl('/agent/voice'), () => apiError(403, 'FORBIDDEN', 'Not allowed.')))
    renderOwnerApp('/voice')
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeVisible()
  })
})
