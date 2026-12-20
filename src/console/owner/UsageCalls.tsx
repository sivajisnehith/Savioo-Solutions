import { Link } from 'react-router'
import { api } from '../api/client.ts'
import type { UsageLine } from '../api/types.ts'
import { formatRupees, type Month } from '../lib/billing.ts'
import { billingKeys } from './billing/billing-queries.ts'
import { formatCallTime, formatClock, phoneEnding } from './calls/call-format.ts'
import { PagedList } from './UsagePagedList.tsx'
import { usePages } from './useUsagePages.ts'
import { PAGE_SIZE } from './usage-query.ts'

export function ChargedCalls({ month }: { readonly month: Month }) {
  const query = usePages<UsageLine>(billingKeys.usage(month), (cursor, signal) =>
    api.get('/billing/usage', { query: { month, cursor, limit: PAGE_SIZE }, signal }),
  )
  return (
    <PagedList
      title="Charged calls"
      query={query}
      empty="No calls were charged this month. Only answered calls are charged."
      more="Show more calls"
    >
      {(lines) =>
        lines.map((line) => (
          <li key={line.call_id}>
            <UsageRow line={line} />
          </li>
        ))
      }
    </PagedList>
  )
}

function UsageRow({ line }: { readonly line: UsageLine }) {
  return (
    <Link
      to={`/history/${encodeURIComponent(line.call_id)}`}
      className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium">{line.customer_name ?? 'No name given'}</span>
        <span className="text-sm text-text-muted">
          <time dateTime={line.answered_at}>{formatCallTime(line.answered_at)}</time>
          {' · '}
          {phoneEnding(line.phone_masked)}
          {' · '}
          <span className="tabular-nums">{formatClock(line.billable_seconds)}</span>
        </span>
      </div>
      <span className="shrink-0 font-medium tabular-nums">{formatRupees(line.amount_paise)}</span>
    </Link>
  )
}
