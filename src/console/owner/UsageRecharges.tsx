import type { Recharge } from '../api/types.ts'
import { StatusBadge, type BadgeTone } from '../components/ui/index.ts'
import { formatRupees } from '../lib/billing.ts'
import { formatDate } from '../lib/format.ts'
import { useRecharges } from './billing/billing-queries.ts'

const RECHARGE_STATUS: Record<Recharge['status'], { label: string; tone: BadgeTone }> = {
  pending: { label: 'Starting', tone: 'neutral' },
  created: { label: 'Waiting for payment', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
  expired: { label: 'Not paid', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  failed: { label: 'Could not start', tone: 'danger' },
}

export function Recharges() {
  const recharges = useRecharges()
  const items = recharges.data?.items ?? []
  if (items.length === 0) return null
  return (
    <section aria-labelledby="recharges-title" className="flex flex-col gap-3">
      <h2 id="recharges-title" className="text-md font-semibold">
        Recharges
      </h2>
      <ul
        aria-label="Recharges"
        className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface"
      >
        {items.map((r) => (
          <li key={r.id} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium tabular-nums">{formatRupees(r.amount_paise)}</span>
              <span className="text-sm text-text-muted">
                <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>
              </span>
            </div>
            <StatusBadge tone={RECHARGE_STATUS[r.status].tone}>
              {RECHARGE_STATUS[r.status].label}
            </StatusBadge>
            {r.status === 'created' && r.payment_url && (
              <a href={r.payment_url} className="text-sm font-medium text-link underline">
                Pay now
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
