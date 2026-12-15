import type { OwnerCall } from '../../api/types'
import { StatusBadge } from '../../components/ui'
import { OUTCOME_LABEL, OUTCOME_TONE, STATUS_LABEL } from './call-format'

const STATUS_TONE = {
  dialling: 'info',
  ringing: 'info',
  talking: 'success',
  ended: 'neutral',
} as const

/** How the call went once it ended; until then, where it is (one place for both). */
export function CallStatusBadge({ call }: { call: Pick<OwnerCall, 'status' | 'outcome'> }) {
  return call.status === 'ended' && call.outcome ? (
    <StatusBadge tone={OUTCOME_TONE[call.outcome]}>{OUTCOME_LABEL[call.outcome]}</StatusBadge>
  ) : (
    <StatusBadge tone={STATUS_TONE[call.status]}>{STATUS_LABEL[call.status]}</StatusBadge>
  )
}
