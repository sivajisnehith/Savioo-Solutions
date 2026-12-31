// What the owner needs from a call without reading it: how it ended, what happened and what
// to do now. Written by a model a few seconds after the call, so it can still be missing.
import type { CallSummary } from '../../api/types'
import { Skeleton, StatusBadge } from '../../components/ui'
import { Details } from '../AccountSection'
import { DETAIL_LABEL, RESULT_LABEL, RESULT_TONE } from './summary-text'

export function SummaryView({ summary }: { readonly summary: CallSummary }) {
  return (
    <div aria-live="polite" className="flex flex-col gap-4">
      <SummaryBody summary={summary} />
    </div>
  )
}

function SummaryBody({ summary }: { readonly summary: CallSummary }) {
  if (summary.status === 'writing') {
    return (
      <>
        <p className="text-sm text-text-muted">The summary is being written…</p>
        <Skeleton className="h-16 w-full" />
      </>
    )
  }
  if (summary.status === 'failed' || summary.result === null) {
    return (
      <p className="text-sm text-text-muted">
        The summary could not be written. Read what was said instead.
      </p>
    )
  }
  return (
    <>
      <div>
        <StatusBadge tone={RESULT_TONE[summary.result]}>{RESULT_LABEL[summary.result]}</StatusBadge>
      </div>
      <p className="break-words">{summary.happened}</p>
      <div className="flex flex-col gap-1 rounded-md border border-border bg-subtle px-3 py-2">
        <h3 className="text-sm font-semibold">Next step</h3>
        <p className="break-words">{summary.next_step ?? 'Nothing to do.'}</p>
      </div>
      <Points title="Not answered" items={summary.unanswered} />
      <Points title="Promised by the agent" items={summary.promised} />
      {summary.details.length > 0 && (
        <Details rows={summary.details.map((d) => [DETAIL_LABEL[d.key], d.text])} />
      )}
      <p className="text-sm text-text-muted">
        Written by AI from what was said. Check the call before you act on something important.
      </p>
    </>
  )
}

function Points({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  if (items.length === 0) return null
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {items.map((item) => (
          <li key={item} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
