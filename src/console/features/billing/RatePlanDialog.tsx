// A new rate plan (Phase 4 B-4). Its price can change later (PriceDialog); the name is the plan's identity: the same name with the same terms finds the existing
// plan, with other terms the server refuses it.
import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  Field,
  Input,
  Select,
  useToast,
} from '../../components/ui'
import { businessKeys } from '../businesses/queries'

const PULSES = [
  { seconds: 60, label: 'Per started minute' },
  { seconds: 30, label: 'Per started 30 seconds' },
  { seconds: 10, label: 'Per started 10 seconds' },
  { seconds: 6, label: 'Per started 6 seconds' },
  { seconds: 1, label: 'Per second' },
] as const

export function RatePlanDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <RatePlanForm onDone={() => onOpenChange(false)} />}
    </Dialog>
  )
}

type Errors = { name?: string; rate?: string }

function RatePlanForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [rate, setRate] = useState('10')
  const [pulse, setPulse] = useState<number>(10)
  const [errors, setErrors] = useState<Errors>({})
  const queryClient = useQueryClient()
  const toast = useToast()
  const create = useMutation({
    mutationFn: (body: { name: string; rate_paise_per_minute: number; pulse_seconds: number }) =>
      api.post('/admin/rate-plans', body),
    onSuccess: (plan) => {
      void queryClient.invalidateQueries({ queryKey: businessKeys.ratePlans })
      toast({ title: `Rate plan "${plan.name}" is ready` })
      onDone()
    },
    onError: (error) => {
      // A name already used for other terms: say so at the field.
      if (isApiError(error) && error.fieldErrors.name) setErrors({ name: error.fieldErrors.name })
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    const trimmed = name.trim()
    if (trimmed.length < 2) next.name = 'Give the plan a name of at least 2 characters.'
    // Rupees per minute, paise allowed (e.g. 4.50).
    const cleaned = rate.replace(/[₹,\s]/g, '')
    const valid = /^\d+(\.\d{1,2})?$/.test(cleaned)
    const paise = valid ? Math.round(Number(cleaned) * 100) : NaN
    if (!valid || paise > 100_000) next.rate = 'Enter a price from ₹0 to ₹1,000 per minute.'
    setErrors(next)
    if (next.name || next.rate) return
    create.mutate({ name: trimmed, rate_paise_per_minute: paise, pulse_seconds: pulse })
  }

  const fieldError = isApiError(create.error) && !!create.error.fieldErrors.name
  return (
    <DialogContent
      title="New rate plan"
      description="How calls are counted cannot be changed later; the price can. Businesses keep their plan until it is replaced on their Rate plan tab."
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        {create.isError && !fieldError && (
          <Alert tone="danger" title="The plan was not created.">
            {errorMessage(create.error)}
            {isApiError(create.error) && create.error.requestId && (
              <span className="mt-1 block text-sm">Reference: {create.error.requestId}</span>
            )}
          </Alert>
        )}
        <Field label="Name" hint="For example: Standard 2027" error={errors.name}>
          {(control) => (
            <Input
              {...control}
              value={name}
              maxLength={60}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field
          label="Price per minute (₹)"
          hint="Before GST. 0 makes calls free."
          error={errors.rate}
        >
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              autoComplete="off"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          )}
        </Field>
        <Field label="Charged" hint="A started step is charged in full.">
          {(control) => (
            <Select {...control} value={pulse} onChange={(e) => setPulse(Number(e.target.value))}>
              {PULSES.map((p) => (
                <option key={p.seconds} value={p.seconds}>
                  {p.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create plan
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}
