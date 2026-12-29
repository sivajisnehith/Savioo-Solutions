import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { TestHours } from '../../api/types'
import { Alert, Button, Dialog, DialogContent, Field, Input, useToast } from '../../components/ui'
import { testHoursKey } from './calling-switch'

const REASON_MIN = 3
const REASON_MAX = 200

type Values = { enabled: boolean; start: string; end: string; phones: string; reason: string }
type Errors = Partial<Record<keyof Values, string>>

function numbersIn(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean)
}

/** What can be told without the server, which checks the numbers and the hours. */
function problems(values: Values): Errors {
  const errors: Errors = {}
  if (!values.start) errors.start = 'Choose a start time.'
  if (!values.end) errors.end = 'Choose an end time.'
  if (values.reason.trim().length < REASON_MIN) {
    errors.reason = `Say why, in at least ${REASON_MIN} characters.`
  }
  return errors
}

type Props = { hours: TestHours; onClose: () => void }

function useTestHoursForm({ hours, onClose }: Props) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [values, setValues] = useState<Values>({
    enabled: hours.enabled,
    start: hours.start,
    end: hours.end,
    phones: hours.phones.join(', '),
    reason: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const save = useMutation({
    mutationFn: () =>
      api.put(
        '/admin/system/test-hours',
        { ...values, phones: numbersIn(values.phones), reason: values.reason.trim() },
        {},
      ),
    onSuccess: (saved) => {
      queryClient.setQueryData(testHoursKey, saved)
      toast({ title: saved.enabled ? 'Test hours saved' : 'Test hours are off' })
      onClose()
    },
    onError: (error) => {
      if (isApiError(error)) setErrors(error.fieldErrors)
    },
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found = problems(values)
    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate()
  }
  const set = (change: Partial<Values>) => setValues((old) => ({ ...old, ...change }))
  return { values, errors, set, submit, save }
}

export function TestHoursDialog(props: Props) {
  const { values, errors, set, submit, save } = useTestHoursForm(props)
  const shownOnField = Object.keys(errors).length > 0
  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent
        title="Edit test hours"
        description="Only for your own phones. Customers keep the business’s calling hours."
      >
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={values.enabled}
              onChange={(e) => set({ enabled: e.target.checked })}
              className="mt-0.5 size-4 shrink-0 accent-accent"
            />
            <span>Allow calls to the test numbers at these hours</span>
          </label>
          <HoursFields values={values} errors={errors} set={set} />
          <NumberAndReason values={values} errors={errors} set={set} />
          {save.isError && !shownOnField && (
            <Alert tone="danger" title={errorMessage(save.error)} />
          )}
          <div className="flex justify-end gap-2">
            <Button onClick={props.onClose}>Cancel</Button>
            <Button type="submit" variant="primary" loading={save.isPending}>
              Save test hours
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type FieldsProps = { values: Values; errors: Errors; set: (change: Partial<Values>) => void }

function HoursFields({ values, errors, set }: FieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="From" hint="India time" error={errors.start}>
        {(control) => (
          <Input
            {...control}
            type="time"
            value={values.start}
            onChange={(e) => set({ start: e.target.value })}
          />
        )}
      </Field>
      <Field label="To" hint="Earlier than From: the next day" error={errors.end}>
        {(control) => (
          <Input
            {...control}
            type="time"
            value={values.end}
            onChange={(e) => set({ end: e.target.value })}
          />
        )}
      </Field>
    </div>
  )
}

function NumberAndReason({ values, errors, set }: FieldsProps) {
  return (
    <>
      <Field
        label="Test numbers"
        hint="Up to 10 Indian mobiles, separated by commas."
        error={errors.phones}
      >
        {(control) => (
          <Input
            {...control}
            inputMode="tel"
            autoComplete="off"
            value={values.phones}
            onChange={(e) => set({ phones: e.target.value })}
          />
        )}
      </Field>
      <Field label="Reason" hint="Kept in the audit log." error={errors.reason}>
        {(control) => (
          <Input
            {...control}
            value={values.reason}
            maxLength={REASON_MAX}
            onChange={(e) => set({ reason: e.target.value })}
          />
        )}
      </Field>
    </>
  )
}
