import type { PriceEffect } from '../../api/types.ts'
import { Alert } from '../../components/ui/index.ts'
import { formatRupees } from '../../lib/billing.ts'
import { describeCost } from './cost-labels.ts'
import type { PriceForm } from './usePriceForm.ts'

/** What the typed price leaves on an average call, and the consent when that is a loss. */
export function PriceEffectNote({ form }: { readonly form: PriceForm }) {
  const { typed, effect, belowCost, values, errors, set } = form
  if (!typed) return null
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <EffectText data={effect.data} failed={effect.isError} belowCost={belowCost} />
      {belowCost && (
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={values.acceptBelowCost}
            aria-invalid={errors.accept ? true : undefined}
            onChange={(e) => set({ acceptBelowCost: e.target.checked })}
            className="mt-0.5 size-4 shrink-0 accent-accent"
          />
          <span>
            Save it below cost
            {errors.accept && <span className="block text-sm text-danger-fg">{errors.accept}</span>}
          </span>
        </label>
      )}
    </div>
  )
}

function EffectText({
  data,
  failed,
  belowCost,
}: {
  readonly data: PriceEffect | undefined
  readonly failed: boolean
  readonly belowCost: boolean
}) {
  if (failed) {
    return (
      <p className="text-sm text-text-muted">What this price leaves could not be worked out.</p>
    )
  }
  if (!data) return <p className="text-sm text-text-muted">Working out what this price leaves…</p>
  if (data.left_paise === null || data.income_paise === null || data.cost_paise === null) {
    return (
      <p className="text-sm text-text-muted">
        No answered calls in the last 90 days to compare this price with.
      </p>
    )
  }
  const sum = `${formatRupees(data.income_paise)} income − ${formatRupees(data.cost_paise)} cost = ${formatRupees(data.left_paise)}`
  return (
    <Alert
      tone={belowCost ? 'warning' : 'info'}
      title={belowCost ? 'An average call would lose money' : 'On an average call'}
    >
      {sum}, before fixed costs. Average call: {data.average_seconds} s, from {data.calls_measured}{' '}
      calls. An estimate.
      {data.missing_costs.length > 0 && (
        <span className="mt-1 block">
          The real cost is higher: no price is entered for{' '}
          {data.missing_costs.map(describeCost).join(', ')}.
        </span>
      )}
    </Alert>
  )
}
