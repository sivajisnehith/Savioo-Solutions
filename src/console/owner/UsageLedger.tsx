import { Link } from 'react-router'
import { api } from '../api/client.ts'
import type { LedgerLine } from '../api/types.ts'
import { formatRupees, formatSignedRupees, type Month } from '../lib/billing.ts'
import { cx } from '../lib/cx.ts'
import { billingKeys } from './billing/billing-queries.ts'
import { formatCallTime } from './calls/call-format.ts'
import { PagedList } from './UsagePagedList.tsx'
import { usePages } from './useUsagePages.ts'
import { PAGE_SIZE } from './usage-query.ts'

function ledgerLabel(line: LedgerLine): string {
  switch (line.entry_type) {
    case 'usage':
      return 'Call'
    case 'recharge':
      return 'Credits bought'
    case 'adjustment':
      return line.amount_paise > 0 ? 'Credit from Savioo' : 'Charge from Savioo'
    default:
      return 'Payment'
  }
}

export function CreditHistory({ month }: { readonly month: Month }) {
  const query = usePages<LedgerLine>(billingKeys.ledger(month), (cursor, signal) =>
    api.get('/billing/ledger', { query: { month, cursor, limit: PAGE_SIZE }, signal }),
  )
  return (
    <PagedList
      title="Credit history"
      query={query}
      empty="Your credits did not change this month."
      more="Show more"
    >
      {(lines) =>
        lines.map((line) => (
          <li key={line.id}>
            <LedgerRow line={line} />
          </li>
        ))
      }
    </PagedList>
  )
}

function LedgerRow({ line }: { readonly line: LedgerLine }) {
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{ledgerLabel(line)}</span>
        <span className="text-sm text-text-muted">
          <time dateTime={line.created_at}>{formatCallTime(line.created_at)}</time>
          {line.note && line.entry_type === 'adjustment' && <> · {line.note}</>}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cx('font-medium tabular-nums', line.amount_paise > 0 && 'text-success-fg')}
        >
          {formatSignedRupees(line.amount_paise)}
        </span>
        <span className="text-sm text-text-muted tabular-nums">
          Left: {formatRupees(line.balance_after_paise)}
        </span>
      </div>
    </>
  )
  return line.call_id ? (
    <Link
      to={`/history/${encodeURIComponent(line.call_id)}`}
      className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle"
    >
      {body}
    </Link>
  ) : (
    <div className="flex min-h-14 items-center gap-3 px-4 py-3">{body}</div>
  )
}
