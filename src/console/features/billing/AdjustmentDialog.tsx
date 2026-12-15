// A correction to a business's balance (Phase 4 B-4): a new ledger entry, never an edit.
// The owner sees the note on their credit history, so it must make sense to them.
import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { Alert, Button, Dialog, DialogContent, Field, Input, useToast } from '../../components/ui'
import { formatRupees } from '../../lib/billing'
import { cx } from '../../lib/cx'
import { billingKeys } from './queries'

const NOTE_MIN = 5
const NOTE_MAX = 500
const AMOUNT_MAX_PAISE = 10_000_000 // ₹1,00,000: the API's limit for one correction

type Direction = 'credit' | 'charge'
type Errors = { amount?: string; note?: string }

export function AdjustmentDialog({
  businessId,
  businessName,
  open,
  onOpenChange,
}: {
  businessId: string
  businessName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <AdjustmentForm
          businessId={businessId}
          businessName={businessName}
          onDone={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}

/** Paise from rupees typed with up to two decimals ("1,250.50"), or null. */
function paiseFrom(text: string): number | null {
  const cleaned = text.replace(/[₹,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return Math.round(Number(cleaned) * 100)
}

function AdjustmentForm({
  businessId,
  businessName,
  onDone,
}: {
  businessId: string
  businessName: string
  onDone: () => void
}) {
  const [direction, setDirection] = useState<Direction>('credit')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  // One Idempotency-Key per correction meant: a retry after a lost answer does not add it
  // twice. Changing what is sent makes it a different correction, with a new key.
  const [intent, setIntent] = useState<{ body: string; key: string } | null>(null)
  const queryClient = useQueryClient()
  const toast = useToast()
  const add = useMutation({
    mutationFn: ({
      body,
      key,
    }: {
      body: { direction: Direction; amount_paise: number; note: string }
      key: string
    }) =>
      api.post('/admin/businesses/{business_id}/billing/adjustments', body, {
        path: { business_id: businessId },
        headers: idempotent(key),
      }),
    onSuccess: (entry) => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast({
        title:
          entry.amount_paise > 0
            ? `${formatRupees(entry.amount_paise)} credited to ${businessName}`
            : `${formatRupees(-entry.amount_paise)} charged to ${businessName}`,
        description: `Balance now ${formatRupees(entry.balance_after_paise)}.`,
      })
      onDone()
    },
  })

  const paise = paiseFrom(amount)
  function submit(event: FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    if (paise === null || paise < 1 || paise > AMOUNT_MAX_PAISE) {
      next.amount = `Enter an amount from ₹0.01 to ${formatRupees(AMOUNT_MAX_PAISE)}.`
    }
    const trimmed = note.trim()
    if (trimmed.length < NOTE_MIN) next.note = 'Say why, in a few words the owner will understand.'
    setErrors(next)
    if (next.amount || next.note || paise === null) return
    const body = { direction, amount_paise: paise, note: trimmed }
    const fingerprint = JSON.stringify(body)
    const key = intent?.body === fingerprint ? intent.key : crypto.randomUUID()
    setIntent({ body: fingerprint, key })
    add.mutate({ body, key })
  }

  const valid = paise !== null && paise >= 1 && paise <= AMOUNT_MAX_PAISE
  const label = valid
    ? direction === 'credit'
      ? `Add ${formatRupees(paise)} credit`
      : `Charge ${formatRupees(paise)}`
    : direction === 'credit'
      ? 'Add credit'
      : 'Charge'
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
