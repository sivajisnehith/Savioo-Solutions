import type { OwnerCall } from '../../api/types'
import { StatusBadge } from '../../components/ui'
import { RESULT_LABEL, RESULT_TONE } from './summary-text'
import { OUTCOME_LABEL, OUTCOME_TONE, STATUS_LABEL } from './call-format'

const STATUS_TONE = {
  dialling: 'info',
  ringing: 'info',
  talking: 'success',
  ended: 'neutral',
} as const

type Shown = Pick<OwnerCall, 'status' | 'outcome'> & { summary?: OwnerCall['summary'] }

/** How the call went once it ended, in the words of its summary when given; until then, where it is (one place for both). */
export function CallStatusBadge({ call }: { readonly call: Shown }) {
  const result = call.outcome === 'answered' ? call.summary?.result : null
  if (call.status === 'ended' && result) {
    return <StatusBadge tone={RESULT_TONE[result]}>{RESULT_LABEL[result]}</StatusBadge>
  }
  return call.status === 'ended' && call.outcome ? (
    <StatusBadge tone={OUTCOME_TONE[call.outcome]}>{OUTCOME_LABEL[call.outcome]}</StatusBadge>
  ) : (
    <StatusBadge tone={STATUS_TONE[call.status]}>{STATUS_LABEL[call.status]}</StatusBadge>
  )
}
