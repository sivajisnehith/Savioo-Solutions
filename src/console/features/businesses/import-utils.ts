import type { KnowledgeImport, KnowledgeImportStatus } from '../../api/types.ts'

/** The words the drafter writes under a heading the website did not cover. */
export const NOT_FOUND = 'NOT FOUND ON WEBSITE'
/** How often a running import is asked for its progress (plan F-1). */
export const POLL_MS = 1500

export const IMPORT_STEPS = [
  { key: 'fetching', label: 'Reading the website' },
  { key: 'extracting', label: 'Finding the text' },
  { key: 'drafting', label: 'Writing the draft' },
] as const

const ORDER: readonly KnowledgeImportStatus[] = [
  'queued',
  'fetching',
  'extracting',
  'drafting',
  'succeeded',
]

export type StepState = 'done' | 'current' | 'waiting'

/** Where each step stands for a job in `status` (a failed job keeps its last step). */
export function stepStates(job: Pick<KnowledgeImport, 'status' | 'extracted_chars'>): StepState[] {
  const reached = job.status === 'failed' ? lastStepReached(job) : ORDER.indexOf(job.status)
  return IMPORT_STEPS.map((step) => {
    const at = ORDER.indexOf(step.key)
    if (at < reached) return 'done'
    return at === reached && job.status !== 'failed' ? 'current' : 'waiting'
  })
}

function lastStepReached(job: Pick<KnowledgeImport, 'extracted_chars'>): number {
  return job.extracted_chars > 0 ? ORDER.indexOf('drafting') : ORDER.indexOf('fetching')
}

export function isFinished(job: Pick<KnowledgeImport, 'status'>): boolean {
  return job.status === 'succeeded' || job.status === 'failed'
}

/** Headings whose section says NOT FOUND ON WEBSITE, in order, each once. Mirrors the
 * backend's sections_not_found, on the text as it is now in the editor. */
export function sectionsNotFound(text: string, headings: readonly string[]): string[] {
  const found: string[] = []
  let current: string | undefined
  for (const line of text.split('\n')) {
    if (headings.includes(line)) current = line
    else if (current && line.toUpperCase().includes(NOT_FOUND) && !found.includes(current))
      found.push(current)
  }
  return found
}

/** Where a heading's line starts in `text`, for moving the cursor there. */
export function headingOffset(text: string, heading: string): number {
  const lines = text.split('\n')
  let offset = 0
  for (const line of lines) {
    if (line === heading) return offset
    offset += line.length + 1
  }
  return -1
}

/** "https://shop.example.com/" shown as "shop.example.com". */
export function siteName(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

/** What staff type, before the server checks it (public https sites only, plan H2). */
export function urlProblem(url: string): string | undefined {
  const text = url.trim()
  if (!text) return 'Enter the business’s website address.'
  try {
    const parsed = new URL(text.includes('://') ? text : `https://${text}`)
    if (parsed.protocol !== 'https:') return 'Use the https:// address of the website.'
  } catch {
    return 'This is not a website address. Example: https://shop.example.com'
  }
  return undefined
}

/** Staff often type the host alone; the API wants the full https:// address. */
export function withScheme(url: string): string {
  const text = url.trim()
  return text.includes('://') ? text : `https://${text}`
}
