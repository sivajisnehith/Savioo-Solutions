import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, idempotent } from '../../api/client.ts'
import type { CostItem, ProviderCostBody } from '../../api/types.ts'
import { useToast } from '../../components/ui/index.ts'
import { AMOUNT_MAX_PAISE, NOTE_MIN, paiseFrom } from './adjustment-values.ts'
import { needsModel } from './cost-labels.ts'
import { fromIndiaTime } from './price-values.ts'
import { billingKeys } from './queries.ts'

type Values = { item: CostItem; model: string; amount: string; from: string; source: string }
type Errors = Partial<Record<keyof Values, string>>

function problems(values: Values, paise: number | null): Errors {
  const errors: Errors = {}
  if (needsModel(values.item) && values.model.trim() === '') errors.model = 'Name the model.'
  if (paise === null || paise > AMOUNT_MAX_PAISE) {
    errors.amount = 'Enter an amount from ₹0 to ₹1,00,000.'
  }
  if (values.source.trim().length < NOTE_MIN) errors.source = 'Say where the figure comes from.'
  return errors
}

export function useProviderCostForm(onDone: () => void) {
  const [values, setValues] = useState<Values>({
    item: 'phone_minute',
    model: '',
    amount: '',
    from: '',
    source: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [intent, setIntent] = useState<{ body: string; key: string } | null>(null)
  const queryClient = useQueryClient()
  const toast = useToast()
  const add = useMutation({
    mutationFn: ({ body, key }: { body: ProviderCostBody; key: string }) =>
      api.post('/admin/provider-costs', body, { headers: idempotent(key) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.all })
      toast({ title: 'Cost added' })
      onDone()
    },
  })
  const set = (change: Partial<Values>) => setValues((old) => ({ ...old, ...change }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const paise = paiseFrom(values.amount)
    const found = problems(values, paise)
    setErrors(found)
    if (paise === null || Object.keys(found).length > 0) return
    const body: ProviderCostBody = {
      item: values.item,
      model: needsModel(values.item) ? values.model.trim() : '',
      amount_paise: paise,
      starts_at: values.from ? fromIndiaTime(`${values.from}T00:00`) : null,
      source: values.source.trim(),
    }
    const fingerprint = JSON.stringify(body)
    const key = intent?.body === fingerprint ? intent.key : crypto.randomUUID()
    setIntent({ body: fingerprint, key })
    add.mutate({ body, key })
  }
  return { values, errors, set, submit, add }
}

export type ProviderCostForm = ReturnType<typeof useProviderCostForm>
