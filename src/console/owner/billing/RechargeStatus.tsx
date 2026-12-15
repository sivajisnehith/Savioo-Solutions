// What became of a recharge, on the way back from Razorpay (/usage?recharge=<id>). The
// address Razorpay returns to says nothing we trust; the server's record of the payment
// does, so it is polled until Razorpay's confirmation reaches us.
import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from '../../api/errors'
import type { Recharge } from '../../api/types'
import { Alert, Button, buttonClasses, Spinner } from '../../components/ui'
import { formatRupees } from '../../lib/billing'
import { billingKeys, isOpen, RECHARGE_POLL_FOR_MS, useRecharge } from './billing-queries'

export function RechargeStatus({ id, onDismiss }: { id: string; onDismiss: () => void }) {
  // After a while, stop asking and say what to do instead.
  const [gaveUp, setGaveUp] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), RECHARGE_POLL_FOR_MS)
    return () => clearTimeout(timer)
  }, [])
  const recharge = useRecharge(id, !gaveUp)
  const queryClient = useQueryClient()
  const paid = recharge.data?.status === 'paid'

  useEffect(() => {
    // The balance, ledger and recharge list change with the payment: read them again.
    if (paid) void queryClient.invalidateQueries({ queryKey: billingKeys.all })
  }, [paid, queryClient])

  const dismiss = (
    <Button size="sm" onClick={onDismiss}>
      Dismiss
    </Button>
  )
  if (recharge.isPending) {
    return (
      <Alert tone="info" title="Checking your payment…">
        <span className="inline-flex items-center gap-2">
          <Spinner className="size-4" /> One moment.
        </span>
      </Alert>
    )
  }
  if (recharge.isError) {
    return (
      <Alert tone="warning" title="We could not check this payment." action={dismiss}>
        {errorMessage(recharge.error)} If you paid, the credits appear below once Razorpay confirms
        it.
      </Alert>
    )
  }
  return <Outcome recharge={recharge.data} gaveUp={gaveUp} dismiss={dismiss} />
}

function Outcome({
  recharge,
  gaveUp,
  dismiss,
}: {
  recharge: Recharge
  gaveUp: boolean
  dismiss: ReactNode
}) {
  const amount = formatRupees(recharge.amount_paise)
  switch (recharge.status) {
    case 'paid':
      return (
        <Alert tone="success" title={`${amount} added to your credits.`} action={dismiss}>
          Thank you. Your calls can go on.
        </Alert>
      )
    case 'expired':
    case 'cancelled':
      return (
        <Alert tone="warning" title={`The ${amount} recharge was not paid.`} action={dismiss}>
          Its payment page has closed and nothing was charged. Start a new recharge to add credits.
        </Alert>
      )
    case 'failed':
      return (
        <Alert tone="danger" title={`The ${amount} recharge could not start.`} action={dismiss}>
          Razorpay did not make a payment page, so nothing was charged. Try again.
        </Alert>
      )
    default:
      if (gaveUp) {
        return (
          <Alert
            tone="warning"
            title="Razorpay has not confirmed this payment yet."
            action={dismiss}
          >
            If you paid, the credits appear here within a few minutes. If you did not,
            {recharge.payment_url
              ? ' you can still pay with the button below.'
              : ' start a new recharge.'}
            {recharge.payment_url && (
              <a href={recharge.payment_url} className={`${buttonClasses('secondary', 'sm')} mt-2`}>
                Pay {amount} on Razorpay
              </a>
            )}
          </Alert>
        )
      }
      return (
        <Alert tone="info" title={`Waiting for Razorpay to confirm your ${amount} payment…`}>
          <span className="flex flex-col items-start gap-2">
            <span className="inline-flex items-center gap-2">
              <Spinner className="size-4" /> This usually takes a few seconds after you pay.
            </span>
            {isOpen(recharge) && recharge.payment_url && (
              <a href={recharge.payment_url} className={buttonClasses('secondary', 'sm')}>
                Not paid yet? Pay {amount} on Razorpay
              </a>
            )}
          </span>
        </Alert>
      )
  }
}
