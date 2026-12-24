import { Check, Circle } from 'lucide-react'
import type { KnowledgeImport } from '../../api/types.ts'
import { Spinner } from '../../components/ui/index.ts'
import { IMPORT_STEPS, siteName, stepStates, type StepState } from './import-utils.ts'

const STATE_WORDS: Record<StepState, string> = {
  done: 'done',
  current: 'in progress',
  waiting: 'not started',
}

function StepIcon({ state }: { readonly state: StepState }) {
  if (state === 'done') return <Check aria-hidden="true" className="size-4 text-success-fg" />
  if (state === 'current') return <Spinner />
  return <Circle aria-hidden="true" className="size-4 text-text-muted" />
}

/** The three steps of an import, polled while it runs (plan F-1). */
export function ImportProgress({ job }: { readonly job: KnowledgeImport }) {
  const states = stepStates(job)
  const pagesRead = job.pages.filter((p) => p.ok).length
  return (
    <div className="flex flex-col gap-3">
      <p className="text-text-muted">
        Reading <span className="font-medium text-text">{siteName(job.source_url)}</span>.{' '}
        {job.status === 'queued' && 'Waiting for another import to finish first.'}
      </p>
      <ol className="flex flex-col gap-2" aria-label="Import steps">
        {IMPORT_STEPS.map((step, i) => {
          const state = states[i] ?? 'waiting'
          return (
            <li key={step.key} className="flex items-center gap-2">
              <StepIcon state={state} />
              <span className={state === 'waiting' ? 'text-text-muted' : 'text-text'}>
                {step.label}
              </span>
              <span className="sr-only">: {STATE_WORDS[state]}</span>
            </li>
          )
        })}
      </ol>
      <p className="text-sm text-text-muted" aria-live="polite">
        {pagesRead > 0 && `${pagesRead} ${pagesRead === 1 ? 'page' : 'pages'} read. `}
        {job.extracted_chars > 0 &&
          `${job.extracted_chars.toLocaleString('en-IN')} characters of text found.`}
      </p>
    </div>
  )
}
