import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client.ts'
import { useToast } from '../../components/ui/index.ts'
import { formatRupees } from '../../lib/billing.ts'
import { billingKeys } from './queries.ts'
import { NOTE_MIN, AMOUNT_MAX_PAISE, paiseFrom } from './adjustment-values.ts'

type Direction = 'credit' | 'charge'

type Errors = { amount?: string; note?: string }

export function useAdjustmentForm({
  businessId,
  businessName,
  onDone,
}: {
  readonly businessId: string
  readonly businessName: string
  readonly onDone: () => void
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
  return { direction, setDirection, amount, setAmount, note, setNote, errors, add, submit, label }
}
