import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isApiError } from '../../api/errors.ts'
import type { NewPriceBody } from '../../api/types.ts'
import { useToast } from '../../components/ui/index.ts'
import { businessKeys } from '../businesses/queries.ts'
import { previewPrice, priceKeys, savePrice, type PriceTarget } from './price-api.ts'
import {
  EMPTY_PRICE,
  priceBody,
  priceErrors,
  ratePaise,
  type PriceErrors,
  type PriceValues,
} from './price-values.ts'
import { billingKeys } from './queries.ts'

function useSavePrice(target: PriceTarget, onDone: () => void) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: ({ body, key }: { body: NewPriceBody; key: string }) =>
      savePrice(target, body, key),
    onSuccess: () => {
      for (const queryKey of [
        priceKeys.all,
        billingKeys.all,
        businessKeys.ratePlans,
        businessKeys.all,
      ]) {
        void queryClient.invalidateQueries({ queryKey })
      }
      toast({ title: `Call price saved for ${target.name}` })
      onDone()
    },
  })
}

export function usePriceForm(target: PriceTarget, onDone: () => void) {
  const [values, setValues] = useState<PriceValues>(EMPTY_PRICE)
  const [errors, setErrors] = useState<PriceErrors>({})
  // One key per price meant: a retry after a lost answer does not set it twice.
  const [intent, setIntent] = useState<{ body: string; key: string } | null>(null)
  const save = useSavePrice(target, onDone)
  const paise = ratePaise(values)
  const effect = useQuery({
    queryKey: priceKeys.effect(target, paise ?? null),
    queryFn: () => previewPrice(target, paise ?? null),
    enabled: paise !== undefined,
  })
  // The server's own answer counts too, for when the preview could not be loaded.
  const refused = isApiError(save.error) && save.error.code === 'PRICE_BELOW_COST'
  const belowCost = paise !== undefined && (effect.data?.below_cost === true || refused)

  const set = (change: Partial<PriceValues>) => setValues((old) => ({ ...old, ...change }))
  // The consent was for the price shown then, not for another one.
  const setRate = (change: Pick<PriceValues, 'rate'> | Pick<PriceValues, 'usePlan'>) => {
    save.reset()
    set({ ...change, acceptBelowCost: false })
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = priceErrors(values, belowCost, new Date())
    setErrors(found)
    if (paise === undefined || Object.keys(found).length > 0) return
    const body = priceBody(values, paise)
    const fingerprint = JSON.stringify(body)
    const key = intent?.body === fingerprint ? intent.key : crypto.randomUUID()
    setIntent({ body: fingerprint, key })
    save.mutate({ body, key })
  }
  return {
    values,
    errors,
    set,
    setRate,
    submit,
    save,
    effect,
    belowCost,
    typed: paise !== undefined,
  }
}

export type PriceForm = ReturnType<typeof usePriceForm>
