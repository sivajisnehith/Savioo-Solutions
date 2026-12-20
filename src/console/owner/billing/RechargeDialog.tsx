// Buying credits (Phase 4 F): the owner picks an amount, we ask the server for Razorpay's
// payment page, and the browser goes there. Credits are added only when Razorpay confirms
// the payment; the Usage page shows that on the way back (RechargeStatus).
import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import { Alert, Button, Dialog, DialogContent, Field, Input } from '../../components/ui'
import {
  formatRupees,
  parseRupees,
  RECHARGE_MAX_RUPEES,
  RECHARGE_MIN_RUPEES,
} from '../../lib/billing'
import { cx } from '../../lib/cx'
import { leaveFor } from './leave-for'

const QUICK_AMOUNTS = [500, 1000, 2000, 5000] as const

export function RechargeDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mounted only while open, so each opening starts with a fresh form. */}
      {open && <RechargeForm />}
    </Dialog>
  )
}

function RechargeForm() {
  const [amount, setAmount] = useState('1000')
  const [error, setError] = useState<string | null>(null)
  // One Idempotency-Key per amount the owner means to pay: pressing again after a lost
  // answer gets the same Razorpay page instead of a second one.
  const [intent, setIntent] = useState<{ paise: number; key: string } | null>(null)
  const start = useMutation({
    mutationFn: ({ paise, key }: { paise: number; key: string }) =>
      api.post('/billing/recharges', { amount_paise: paise }, { headers: idempotent(key) }),
    onSuccess: (recharge) => {
      if (recharge.payment_url) leaveFor.go(recharge.payment_url)
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parseRupees(amount, { min: RECHARGE_MIN_RUPEES, max: RECHARGE_MAX_RUPEES })
    if ('error' in parsed) {
      setError(parsed.error)
      return
    }
    setError(null)
    const key = intent?.paise === parsed.paise ? intent.key : crypto.randomUUID()
    setIntent({ paise: parsed.paise, key })
    start.mutate({ paise: parsed.paise, key })
  }

  const leaving = start.isSuccess && !!start.data.payment_url
  return (
    <DialogContent
      title="Recharge credits"
      description="1 credit is ₹1. You pay on Razorpay's secure page; credits are added as soon as Razorpay confirms the payment."
      size="sm"
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {start.isError && (
          <Alert tone="danger" title="The payment page could not be opened.">
            {errorMessage(start.error)}
            {isApiError(start.error) && start.error.requestId && (
              <span className="mt-1 block text-sm">Reference: {start.error.requestId}</span>
            )}
          </Alert>
        )}
        {start.isSuccess && !start.data.payment_url && (
          <Alert tone="danger" title="The payment page could not be opened.">
            Razorpay did not make a payment page. Nothing was charged; try again in a few minutes.
          </Alert>
        )}
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">Choose an amount</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QUICK_AMOUNTS.map((rupees) => {
              const chosen = amount.replace(/[₹,\s]/g, '') === String(rupees)
              return (
                <button
                  key={rupees}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => {
                    setAmount(String(rupees))
                    setError(null)
                  }}
                  className={cx(
                    'h-10 rounded-md border text-base font-medium tabular-nums transition-colors duration-100',
                    chosen
                      ? 'border-link bg-selected text-link'
                      : 'border-border-strong bg-surface hover:bg-subtle',
                  )}
                >
                  {formatRupees(rupees * 100)}
                </button>
              )
            })}
          </div>
        </fieldset>
        <Field
          label="Amount in rupees"
          hint={`Any whole amount from ${formatRupees(RECHARGE_MIN_RUPEES * 100)} to ${formatRupees(RECHARGE_MAX_RUPEES * 100)}.`}
          error={error ?? undefined}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="numeric"
              autoComplete="off"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          )}
        </Field>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={start.isPending || leaving}>
            {leaving ? 'Opening Razorpay…' : 'Continue to payment'}
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}
