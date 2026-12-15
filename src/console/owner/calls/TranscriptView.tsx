// What was said on a call, in order: on the live card and on a call's page.
import type { Transcript } from '../../api/types'
import { cx } from '../../lib/cx'

type Props = {
  transcript: Transcript
  customerName: string | null
  /** While the call is live: new lines are read out politely to screen readers. */
  live: boolean
}

export function TranscriptView({ transcript, customerName, live }: Props) {
  const customer = customerName ?? 'Customer'
  if (transcript.lines.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        {live ? 'What they say appears here once the call is answered.' : 'Nothing was said.'}
      </p>
    )
  }
  return (
    <div role="log" aria-live={live ? 'polite' : 'off'} aria-label="Transcript">
      <ol className="flex flex-col gap-3">
        {transcript.lines.map((line) => (
          <li key={line.seq} className="flex flex-col gap-0.5">
            <span
              className={cx(
                'text-xs font-semibold',
                line.speaker === 'agent' ? 'text-link' : 'text-text-muted',
              )}
            >
              {line.speaker === 'agent' ? 'Agent' : customer}
            </span>
            <span className="break-words">
              {line.text}
              {line.interrupted && <span className="text-text-muted"> (cut off)</span>}
            </span>
          </li>
        ))}
      </ol>
      {!live && !transcript.complete && (
        <p className="mt-3 text-sm text-text-muted">The last lines are still being saved.</p>
      )}
    </div>
  )
}
