// Calls in columns from 768px; on a phone each call is a small block. One list for both, so
// assistive tech meets each call once, and the whole row opens it.
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import type { OwnerCall } from '../../api/types'
import { formatRupees } from '../../lib/billing'
import { formatCallTime, formatClock, phoneEnding } from './call-format'
import { CallStatusBadge } from './CallStatusBadge'

const COLUMNS =
  'md:grid-cols-[minmax(0,1fr)_minmax(13.5rem,1fr)_8.5rem_3.5rem_4.5rem_1rem] md:items-center md:gap-x-4'

export function CallTable({ calls }: { readonly calls: readonly OwnerCall[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      {/* Each value explains itself when read aloud, so the column names are for the eye. */}
      <div
        aria-hidden="true"
        className={`hidden h-9 border-b border-border px-4 text-xs font-medium text-text-faint md:grid ${COLUMNS}`}
      >
        <span>Customer</span>
        <span>How it went</span>
        <span>When (IST)</span>
        <span className="text-right">Length</span>
        <span className="text-right">Cost</span>
      </div>
      <ul aria-label="Calls" className="flex flex-col divide-y divide-border">
        {calls.map((call) => (
          <li key={call.call_id}>
            <CallRow call={call} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function CallRow({ call }: { readonly call: OwnerCall }) {
  return (
    <Link
      to={`/history/${encodeURIComponent(call.call_id)}`}
      className={`grid min-h-14 grid-cols-[minmax(0,1fr)_auto] content-center gap-x-3 gap-y-1.5 px-4 py-2.5 transition-colors duration-100 hover:bg-subtle ${COLUMNS}`}
    >
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{call.customer_name ?? 'No name given'}</span>
        <span className="text-sm text-text-muted">{phoneEnding(call.phone_masked)}</span>
      </span>
      <time
        dateTime={call.created_at}
        className="text-right text-sm text-text-muted tabular-nums md:order-2 md:text-left"
      >
        {formatCallTime(call.created_at)}
      </time>
      <span className="min-w-0 md:order-1">
        <CallStatusBadge call={call} />
      </span>
      <span className="flex justify-end gap-3 text-sm tabular-nums md:order-3 md:contents">
        <Figure
          value={call.duration_seconds === null ? null : formatClock(call.duration_seconds)}
        />
        <Figure value={call.charge_paise === null ? null : formatRupees(call.charge_paise)} />
      </span>
      <ChevronRight
        aria-hidden="true"
        className="hidden size-4 text-text-faint md:order-4 md:block"
      />
    </Link>
  )
}

/** Nothing to show keeps its column on a wide screen and takes no room on a phone. */
function Figure({ value }: { readonly value: string | null }) {
  if (value === null) {
    return (
      <span aria-hidden="true" className="hidden text-right text-text-faint md:order-3 md:block">
        –
      </span>
    )
  }
  return <span className="text-right md:order-3">{value}</span>
}
