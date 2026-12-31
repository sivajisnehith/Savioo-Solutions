import type { CallSummary } from '../../api/types'
import type { BadgeTone } from '../../components/ui'

type Result = NonNullable<CallSummary['result']>
type DetailKey = CallSummary['details'][number]['key']

export const RESULT_LABEL: Record<Result, string> = {
  interested: 'Interested',
  call_back: 'Call back',
  not_interested: 'Not interested',
  undecided: 'Undecided',
  solved: 'Solved',
  needs_team: 'Needs your team',
  confirmed: 'Confirmed',
  wants_change: 'Wants to change',
  cancelled: 'Cancelled',
  unclear: 'Unclear',
  wrong_person: 'Wrong person',
  opted_out: 'Asked not to be called again',
  too_short: 'Too short to tell',
}

export const RESULT_TONE: Record<Result, BadgeTone> = {
  interested: 'success',
  call_back: 'info',
  not_interested: 'neutral',
  undecided: 'neutral',
  solved: 'success',
  needs_team: 'warning',
  confirmed: 'success',
  wants_change: 'warning',
  cancelled: 'neutral',
  unclear: 'neutral',
  wrong_person: 'neutral',
  opted_out: 'warning',
  too_short: 'neutral',
}

export const DETAIL_LABEL: Record<DetailKey, string> = {
  need: 'Needs',
  for_whom: 'For',
  budget: 'Budget',
  wanted_by: 'Wanted by',
  liked: 'Liked',
  objection: 'Hesitation',
  best_time: 'Best time',
  problem: 'Problem',
  agreed: 'Agreed',
  unhappy: 'Unhappy about',
  new_time: 'New time',
}
