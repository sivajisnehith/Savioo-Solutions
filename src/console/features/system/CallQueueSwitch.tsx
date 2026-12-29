// The call queue for owners' calls: on, a busy line means a place in line; off, the owner
// is told to try again later. Calls already waiting still ring after switching it off.
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { CallQueueState } from '../../api/types'
import { callQueueKey } from './calling-switch'
import { SystemSwitch, type SwitchChange } from './SystemSwitch'

const TURN_ON: SwitchChange = {
  button: 'Switch on the queue',
  title: 'Switch on the call queue for every business?',
  description:
    'When the line is busy, an owner’s call waits its turn and rings by itself. Owners see their place in line.',
  confirm: 'Switch on',
  tone: 'primary',
}

function turnOff(waiting: number): SwitchChange {
  let stillRing = ''
  if (waiting === 1) stillRing = ' The 1 call already waiting still rings.'
  if (waiting > 1) stillRing = ` The ${waiting} calls already waiting still ring.`
  return {
    button: 'Switch off the queue',
    title: 'Switch off the call queue for every business?',
    description: `When the line is busy, owners are told to try again later.${stillRing}`,
    confirm: 'Switch off',
    tone: 'danger',
  }
}

export function CallQueueSwitch({ state }: { state: CallQueueState }) {
  const queryClient = useQueryClient()
  const save = async (reason: string) => {
    const next = await api.put('/admin/system/call-queue', { enabled: !state.enabled, reason }, {})
    queryClient.setQueryData(callQueueKey, next)
    return next.enabled ? 'Call queue switched on' : 'Call queue switched off'
  }
  return (
    <SystemSwitch
      title="Call queue"
      status={state.enabled ? { label: 'On', tone: 'success' } : { label: 'Off', tone: 'neutral' }}
      summary={
        state.enabled
          ? 'When the line is busy, an owner’s call waits its turn and rings by itself.'
          : 'When the line is busy, owners are told to try again later.'
      }
      facts={[{ term: 'Calls waiting', value: state.waiting_calls }]}
      updatedAt={state.updated_at}
      updatedBy={state.updated_by}
      change={state.enabled ? turnOff(state.waiting_calls) : TURN_ON}
      save={save}
    />
  )
}
