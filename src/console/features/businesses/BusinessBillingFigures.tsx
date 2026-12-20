import { type ReactNode } from 'react'
import type { BillingSummary } from '../../api/types.ts'
import { Alert } from '../../components/ui/index.ts'
import { describeRate, formatRupees, formatSignedRupees } from '../../lib/billing.ts'

export function Figures({ summary }: { readonly summary: BillingSummary }) {
  const figures: [string, ReactNode][] = [
    [
      'Credits left now',
      <span key="b" className={summary.balance_paise < 0 ? 'text-danger-fg' : undefined}>
        {formatRupees(summary.balance_paise)}
      </span>,
    ],
    ['Calls charged', summary.calls_charged],
    ['Charged for calls', formatRupees(summary.charged_paise)],
    ['Corrections', formatSignedRupees(summary.adjustments_paise)],
    ['Recharged', formatRupees(summary.recharged_paise)],
    [
      'Spent / monthly limit',
      summary.spend_cap_paise === null
        ? `${formatRupees(summary.spent_paise)} / no limit`
        : `${formatRupees(summary.spent_paise)} / ${formatRupees(summary.spend_cap_paise)}`,
    ],
  ]
  return (
    <section aria-labelledby="month-figures" className="flex flex-col gap-3">
      <h3 id="month-figures" className="sr-only">
        The month in figures
      </h3>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-sm text-text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {summary.rate_plan ? (
        <p className="text-sm text-text-muted">
          Plan: {summary.rate_plan.name}, {describeRate(summary.rate_plan)}.
        </p>
      ) : (
        <Alert tone="warning" title="No rate plan">
          Calls of this business are not charged until it has one (Rate plan tab).
        </Alert>
      )}
    </section>
  )
}
