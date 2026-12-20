import { errorMessage, isApiError } from '../../api/errors.ts'
import { Alert, Button, DialogContent, Field, Input } from '../../components/ui/index.ts'
import { cx } from '../../lib/cx.ts'
import { useAdjustmentForm } from './useAdjustmentForm.ts'
import { NOTE_MIN, NOTE_MAX } from './adjustment-values.ts'

export function AdjustmentForm({
  businessId,
  businessName,
  onDone,
}: {
  readonly businessId: string
  readonly businessName: string
  readonly onDone: () => void
}) {
  const { direction, setDirection, amount, setAmount, note, setNote, errors, add, submit, label } =
    useAdjustmentForm({ businessId, businessName, onDone })
  return (
    <DialogContent
      title={`Correct ${businessName}'s balance`}
      description="This adds an entry to the ledger; nothing is ever edited or removed. The owner sees the note."
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {add.isError && (
          <Alert tone="danger" title="The correction was not saved.">
            {errorMessage(add.error)}
            {isApiError(add.error) && add.error.requestId && (
              <span className="mt-1 block text-sm">Reference: {add.error.requestId}</span>
            )}
          </Alert>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">Correction</legend>
          {(
            [
              ['credit', 'Add credit', 'For example a refund for a failed call, or a free trial.'],
              ['charge', 'Charge', 'For example a call that was not charged.'],
            ] as const
          ).map(([value, title, hint]) => (
            <div
              key={value}
              className={cx(
                'flex items-start gap-3 rounded-md border p-3',
                direction === value ? 'border-link' : 'border-border',
              )}
            >
              <input
                id={`direction-${value}`}
                aria-describedby={`direction-${value}-hint`}
                type="radio"
                name="direction"
                value={value}
                checked={direction === value}
                onChange={() => setDirection(value)}
                className="mt-0.5 size-4 accent-accent"
              />
              <div className="flex flex-col gap-0.5">
                <label htmlFor={`direction-${value}`} className="font-medium">
                  {title}
                </label>
                <p id={`direction-${value}-hint`} className="text-sm text-text-muted">
                  {hint}
                </p>
              </div>
            </div>
          ))}
        </fieldset>
        <Field label="Amount (₹)" error={errors.amount}>
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Note for the owner"
          hint={`Why this correction is made. ${NOTE_MIN} to ${NOTE_MAX} characters.`}
          error={errors.note}
        >
          {(control) => (
            <textarea
              {...control}
              value={note}
              maxLength={NOTE_MAX}
              rows={3}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-base text-text shadow-xs hover:border-text-faint focus-visible:border-focus aria-invalid:border-danger-fg"
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={add.isPending}>
            {label}
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}
