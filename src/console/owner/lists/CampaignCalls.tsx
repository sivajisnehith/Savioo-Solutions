// Each customer of the list and how it went, in the order of the file.
import { Link } from 'react-router'
import { errorMessage } from '../../api/errors'
import type { Campaign, CampaignCall } from '../../api/types'
import { Button, Skeleton, StatusBadge } from '../../components/ui'
import { formatCallTime, OUTCOME_LABEL, phoneEnding } from '../calls/call-format'
import { CALL_LABEL } from './campaign-text'
import { useCampaignCalls } from './list-queries'

export function CampaignCalls({ campaign }: { campaign: Campaign }) {
  const calls = useCampaignCalls(campaign)
  const items = calls.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <section aria-label="Customers" className="flex flex-col gap-3">
      <h2 className="text-md font-semibold">Customers</h2>
      {calls.isPending && <Skeleton className="h-40 w-full" />}
      {calls.isError && (
        <div className="flex flex-col items-start gap-2 text-sm">
          <p className="text-danger-fg">{errorMessage(calls.error)}</p>
          <Button size="sm" loading={calls.isFetching} onClick={() => void calls.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map((item) => (
            <CustomerRow key={item.id} item={item} />
          ))}
        </ul>
      )}
      {calls.hasNextPage && (
        <Button
          className="self-start"
          loading={calls.isFetchingNextPage}
          onClick={() => void calls.fetchNextPage()}
        >
          Show more customers
        </Button>
      )}
    </section>
  )
}

function CustomerRow({ item }: { item: CampaignCall }) {
  const { text, tone } = CALL_LABEL[item.status]
  const who = item.customer_name ?? 'No name given'
  return (
    <li className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5">
      <span className="flex min-w-40 flex-1 flex-col">
        <span className="font-medium break-words">{who}</span>
        <span className="text-sm text-text-muted">{phoneEnding(item.phone_masked)}</span>
      </span>
      <span className="text-sm text-text-muted">{lastCall(item)}</span>
      <StatusBadge tone={tone}>{text}</StatusBadge>
      {item.call_id && (
        <Link
          to={`/history/${encodeURIComponent(item.call_id)}`}
          aria-label={`Open the call with ${who}`}
          className="inline-flex min-h-7 items-center font-medium text-link hover:underline"
        >
          Open call
        </Link>
      )}
    </li>
  )
}

function lastCall({ outcome, next_attempt_at }: CampaignCall): string | null {
  if (outcome === null || outcome === 'answered') return null
  const how = OUTCOME_LABEL[outcome]
  return next_attempt_at === null ? how : `${how}. Again from ${formatCallTime(next_attempt_at)}`
}
