// The words for a campaign and its customers, in one place.
import type { Campaign, CampaignCall } from '../../api/types'
import type { BadgeTone } from '../../components/ui'

type Label = { readonly text: string; readonly tone: BadgeTone }

export const HELD_BACK: Record<NonNullable<Campaign['held_back']>, string> = {
  credits: 'Not enough credits. Calling goes on by itself after you recharge.',
  daily_limit: "Today's calls are used up. Calling goes on tomorrow.",
  spend_limit:
    "This month's spending limit is reached. Ask your Savioo contact to raise it, or wait for next month.",
  outside_hours: 'Outside your calling hours. Calling goes on when they start again.',
  calling_off: 'Calling is switched off right now. It goes on when it is switched on again.',
}

export function campaignLabel({ status, held_back }: Campaign): Label {
  switch (status) {
    case 'running':
      return held_back === null
        ? { text: 'Calling', tone: 'info' }
        : { text: 'Waiting', tone: 'warning' }
    case 'paused':
      return { text: 'Paused', tone: 'warning' }
    case 'cancelled':
      return { text: 'Cancelled', tone: 'neutral' }
    case 'finished':
      return { text: 'Finished', tone: 'success' }
  }
}

export const CALL_LABEL: Record<CampaignCall['status'], Label> = {
  waiting: { text: 'Waiting', tone: 'neutral' },
  calling: { text: 'Calling now', tone: 'info' },
  reached: { text: 'Reached', tone: 'success' },
  not_reached: { text: 'Not reached', tone: 'warning' },
  left_out: { text: 'Does not want calls', tone: 'neutral' },
  not_called: { text: 'Not called', tone: 'neutral' },
}

export function count(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
}

/** Customers nobody has to call any more. */
export function doneCount(c: Campaign): number {
  return c.contact_count - c.waiting - c.calling
}
