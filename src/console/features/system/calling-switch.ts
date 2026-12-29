// The global calling switch, read where it matters outside the System page. A business
// can be "On" in its own settings while every call is paused from System; its pages say
// so, or the pause looks like it did nothing.
import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'

export const callingKey = ['system', 'calling'] as const
export const callQueueKey = ['system', 'call-queue'] as const
export const testHoursKey = ['system', 'test-hours'] as const
const REFRESH_MS = 30_000

export function useCallingSwitch() {
  return useQuery({
    queryKey: callingKey,
    queryFn: ({ signal }) => api.get('/admin/system/calling', { signal }),
    refetchInterval: REFRESH_MS,
  })
}

/** True only when the switch is known to be off: an error or a slow load shows nothing. */
export function useCallingPaused(): boolean {
  return useCallingSwitch().data?.enabled === false
}
