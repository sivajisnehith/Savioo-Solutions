// Calling for every business at once (Phase 3 F-6). Off stops new calls at once (owners
// are told calling is paused, website leads wait); calls in progress go on to their end.
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { CallingState } from '../../api/types'
import { callingKey } from './calling-switch'
import { SystemSwitch, type SwitchChange } from './SystemSwitch'

const RESUME: SwitchChange = {
  button: 'Resume calling',
  title: 'Resume calling for every business?',
  description: 'Owners can start calls again and waiting website leads are called.',
  confirm: 'Resume calling',
  tone: 'primary',
}

function pause(liveCalls: number): SwitchChange {
  let inProgress = ''
  if (liveCalls === 1) inProgress = ' The call in progress goes on to its end.'
  if (liveCalls > 1) inProgress = ` The ${liveCalls} calls in progress go on to their end.`
  return {
    button: 'Pause all calling',
    title: 'Pause calling for every business?',
    description: `No new calls start until someone resumes calling.${inProgress}`,
    confirm: 'Pause calling',
    tone: 'danger',
  }
}

export function CallingSwitch({ state }: { state: CallingState }) {
  const queryClient = useQueryClient()
  const save = async (reason: string) => {
    const next = await api.put('/admin/system/calling', { enabled: !state.enabled, reason }, {})
    queryClient.setQueryData(callingKey, next)
    return next.enabled ? 'Calling resumed' : 'Calling paused for every business'
  }
  return (
    <SystemSwitch
      title="Calling"
      status={
        state.enabled ? { label: 'On', tone: 'success' } : { label: 'Paused', tone: 'danger' }
      }
      summary={
        state.enabled
          ? 'Owners can start calls and website leads are called, within each business’s hours and limits.'
          : 'No new calls start. Owners are told calling is paused; website leads wait until it resumes.'
      }
      facts={[{ term: 'Calls in progress', value: state.live_calls }]}
      updatedAt={state.updated_at}
      updatedBy={state.updated_by}
      change={state.enabled ? pause(state.live_calls) : RESUME}
      save={save}
    />
  )
}
