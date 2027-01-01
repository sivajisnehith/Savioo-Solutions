// Teaching the agent, against a pretend server.
import { http, HttpResponse } from 'msw'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Known, Teaching } from '../../api/types'
import { expectNoA11yViolations } from '../../test/a11y'
import { ownerMe } from '../../test/msw/fixtures'
import { apiError, apiUrl, server } from '../../test/msw/server'
import { findHeading, renderOwnerApp } from '../../test/render-app'
import * as files from './files'

const PRODUCTS = 'PRODUCTS AND SERVICES (with prices as they should be spoken)'
const NEVER = 'DO NOT SAY'

const known: Known = {
  sections: [
    { heading: PRODUCTS, lines: ['- Hostel fee is Rs 7,000.'], can_remove: true },
    { heading: NEVER, lines: ['- Never promise a rank.'], can_remove: false },
  ],
  headings: [PRODUCTS, NEVER],
  chars: 1_234,
  max_chars: 30_000,
}

const ready: Teaching = {
  id: '11111111-1111-4111-8111-111111111111',
  source: 'photo',
  label: null,
  status: 'ready',
  sent_text: 'HOSTEL 8000\nBUS 1800',
  facts: [
    { heading: PRODUCTS, text: 'Hostel fee is Rs 8,000.', replaces: '- Hostel fee is Rs 7,000.' },
    { heading: PRODUCTS, text: 'Bus is Rs 1,800.', replaces: null },
  ],
  problem: null,
  created_at: '2027-01-01T05:00:00Z',
  poll_after_ms: null,
}
const reading: Teaching = {
  ...ready,
  status: 'reading',
  facts: [],
  sent_text: null,
  poll_after_ms: 20,
}

let items: Teaching[]
let sent: { body: unknown; key: string | null }[]

beforeEach(() => {
  items = []
  sent = []
  server.use(
    http.get(apiUrl('/me'), () => HttpResponse.json(ownerMe)),
    http.get(apiUrl('/knowledge'), () => HttpResponse.json(known)),
    http.get(apiUrl('/knowledge/teachings'), () => HttpResponse.json({ items })),
    http.post(apiUrl('/knowledge/teachings'), async ({ request }) => {
      sent.push({ body: await request.json(), key: request.headers.get('Idempotency-Key') })
      return HttpResponse.json(reading, { status: 202 })
    }),
  )
})
afterEach(() => window.history.replaceState(null, '', '/'))

async function open() {
  renderOwnerApp('/teach')
  await findHeading('Teach')
  await screen.findByRole('region', { name: 'Teach something new' })
  return userEvent.setup()
}

describe('teaching', () => {
  it('offers the guide to what the agent needs', async () => {
    renderOwnerApp('/teach')
    const guide = await screen.findByRole('link', { name: 'Download guide (Word)' })
    expect(guide).toHaveAttribute('href', '/savioo-agent-guide.docx')
    expect(guide).toHaveAttribute('download')
  })

  it('sends a typed text and empties the box', async () => {
    const user = await open()
    await user.click(screen.getByRole('button', { name: 'Send' }))
    expect(screen.getByText('Write something first.')).toBeVisible()
    expect(sent).toEqual([])

    const box = screen.getByLabelText('What should your agent know?')
    await user.type(box, 'Hostel is 8000')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(box).toHaveValue(''))
    expect(sent.map((s) => s.body)).toEqual([{ source: 'text', text: 'Hostel is 8000' }])
    await expectNoA11yViolations(document.body)
  })

  it('reads a page whose address was pasted without https', async () => {
    const user = await open()
    await user.click(screen.getByRole('radio', { name: 'Web page' }))
    await user.type(screen.getByLabelText('Link of the page'), 'shop.example/prices')
    await user.click(screen.getByRole('button', { name: 'Read this page' }))
    await waitFor(() =>
      expect(sent[0]?.body).toEqual({ source: 'webpage', url: 'https://shop.example/prices' }),
    )
  })

  it('sends the same request again after a lost answer', async () => {
    vi.spyOn(files, 'photoToBase64').mockResolvedValue('cGhvdG8=')
    const user = await open()
    server.use(
      http.post(
        apiUrl('/knowledge/teachings'),
        ({ request }) => {
          sent.push({ body: null, key: request.headers.get('Idempotency-Key') })
          return HttpResponse.error()
        },
        { once: true },
      ),
    )
    await user.click(screen.getByRole('radio', { name: 'Photo' }))
    const photo = new File(['x'], 'prices.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('Photo', { selector: '[type=file]' }), photo)
    expect(await screen.findByText(/Can't reach the server/)).toBeVisible()
    await user.upload(screen.getByLabelText('Photo', { selector: '[type=file]' }), photo)
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent[1]?.body).toEqual({ source: 'photo', image: 'cGhvdG8=' })
    expect(sent[1]?.key).toBe(sent[0]?.key)
  })

  it('says why a file cannot be used, and that the microphone is blocked', async () => {
    vi.spyOn(files, 'voiceToBase64').mockRejectedValue(new files.FileProblem('Too long.'))
    const user = await open()
    await user.click(screen.getByRole('radio', { name: 'Voice note' }))
    await user.upload(
      screen.getByLabelText('Or choose a voice note'),
      new File(['x'], 'note.ogg', { type: 'audio/ogg' }),
    )
    expect(await screen.findByText('Too long.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Record' })) // jsdom has no microphone
    expect(await screen.findByText(/microphone is not allowed/)).toBeVisible()
    expect(sent).toEqual([])
  })
})

describe('checking what was read', () => {
  it('shows the facts once read, and adds only what the owner keeps', async () => {
    const approved: unknown[] = []
    items = [reading]
    server.use(
      http.post(apiUrl('/knowledge/teachings/:id/approve'), async ({ request }) => {
        approved.push(await request.json())
        items = [{ ...ready, status: 'approved' }]
        return HttpResponse.json(items[0])
      }),
    )
    const user = await open()
    expect(await screen.findByText('Reading Your photo')).toBeVisible()
    items = [ready]

    const review = await screen.findByRole('region', { name: 'Check these facts' })
    expect(within(review).getByText('Replaces: Hostel fee is Rs 7,000.')).toBeVisible()
    expect(within(review).getByText(/HOSTEL 8000/)).toBeInTheDocument()
    await expectNoA11yViolations(document.body)
    const first = within(review).getByLabelText('Fact 1')
    await user.clear(first)
    await user.click(within(review).getByRole('button', { name: 'Add 2 facts' }))
    expect(within(review).getByText('Write the fact, or leave it out.')).toBeVisible()
    expect(approved).toEqual([])
    await user.type(first, 'Hostel fee is Rs 8,500.')
    const section = within(review).getByLabelText('Section of fact 2')
    await user.selectOptions(section, 'What the agent must not say')
    expect(within(review).getByText('Only Savioo can remove this later.')).toBeVisible()
    await user.click(within(review).getByRole('button', { name: 'Leave out fact 2' }))
    await user.click(within(review).getByRole('button', { name: 'Add 1 fact' }))

    await waitFor(() => expect(review).not.toBeInTheDocument())
    const [fact] = ready.facts
    expect(approved).toEqual([{ facts: [{ ...fact, text: 'Hostel fee is Rs 8,500.' }] }])
  })

  it('keeps the old line too when the owner says so', async () => {
    const approved: unknown[] = []
    items = [ready]
    server.use(
      http.post(apiUrl('/knowledge/teachings/:id/approve'), async ({ request }) => {
        approved.push(await request.json())
        return HttpResponse.json({ ...ready, status: 'approved' })
      }),
    )
    const user = await open()
    await user.click(await screen.findByRole('button', { name: /^Keep the old line too/ }))
    expect(screen.queryByText(/^Replaces:/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add 2 facts' }))
    await waitFor(() =>
      expect(approved).toEqual([{ facts: ready.facts.map((f) => ({ ...f, replaces: null })) }]),
    )
  })

  it('says why something could not be read, until closed', async () => {
    items = [{ ...ready, status: 'failed', facts: [], problem: 'No text was found in this photo.' }]
    server.use(
      http.post(apiUrl('/knowledge/teachings/:id/discard'), () => {
        items = []
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = await open()
    const problem = await screen.findByText('No text was found in this photo.')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(problem).not.toBeInTheDocument())
  })
})

describe('what the agent knows', () => {
  it('removes a line after asking, but never a rule set by Savioo', async () => {
    const removed: unknown[] = []
    server.use(
      http.post(apiUrl('/knowledge/forget'), async ({ request }) => {
        removed.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = await open()
    expect(screen.getByText('1,234 of 30,000 characters used')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Remove: Never promise a rank.' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Remove: Hostel fee is Rs 7,000.' }))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(removed).toEqual([{ line: '- Hostel fee is Rs 7,000.' }]))
  })

  it('says so when the server is older', async () => {
    server.use(http.get(apiUrl('/knowledge'), () => apiError(404, 'NOT_FOUND', 'Not found.')))
    renderOwnerApp('/teach')
    expect(await screen.findByText('Teaching is not available yet.')).toBeVisible()
  })
})
