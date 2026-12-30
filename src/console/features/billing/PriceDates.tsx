import { Field, Input } from '../../components/ui/index.ts'
import type { PriceForm } from './usePriceForm.ts'

/** From when, and for an offer until when. Without a choice: from now on. */
export function PriceDates({ form: { values, errors, set } }: { readonly form: PriceForm }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">When</legend>
      <Choice
        label="Start later, not now"
        checked={values.later}
        onChange={(later) => set({ later })}
      />
      {values.later && (
        <Moment
          label="Starts"
          value={values.starts}
          error={errors.starts}
          onChange={(starts) => set({ starts })}
        />
      )}
      <Choice
        label="This is an offer that ends"
        checked={values.offer}
        onChange={(offer) => set({ offer })}
      />
      {values.offer && (
        <Moment
          label="Ends"
          hint="India time. The price before the offer applies again."
          value={values.ends}
          error={errors.ends}
          onChange={(ends) => set({ ends })}
        />
      )}
    </fieldset>
  )
}

function Choice({
  label,
  checked,
  onChange,
}: {
  readonly label: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-accent"
      />
      <span>{label}</span>
    </label>
  )
}

function Moment({
  label,
  hint = 'India time.',
  value,
  error,
  onChange,
}: {
  readonly label: string
  readonly hint?: string
  readonly value: string
  readonly error: string | undefined
  readonly onChange: (value: string) => void
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <Input
          {...control}
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  )
}
