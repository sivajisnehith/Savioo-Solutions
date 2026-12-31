// Caller ID, calling hours and the business's own limits.
import { useCallback, useId } from 'react'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { api, ifMatch } from '../../api/client'
import type { Business } from '../../api/types'
import { Alert, Button, Field, Input, Select } from '../../components/ui'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { CallingPausedNotice } from '../system/CallingPausedNotice'
import { useBusinessContext } from './business-context'
import { applyFieldErrors, changedOnly, useAfterSave, useBaseline } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { businessKeys } from './queries'

// Mirrors backend tenancy limits: TRAI hours, caps and call length.
const EARLIEST = '09:00'
const LATEST = '21:00'
const DAILY_CAP_MAX = 1000
const MINUTES_MIN = 1
const MINUTES_MAX = 15
const SPEND_CAP_MAX_RUPEES = 10 ** 10

const whole = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max, {
      message: `${label} must be a whole number from ${min} to ${max.toLocaleString('en-IN')}.`,
    })

const schema = z
  .object({
    default_caller_id: z.string(),
    calling_window_start: z.string().regex(/^\d\d:\d\d$/, 'Enter a time.'),
    calling_window_end: z.string().regex(/^\d\d:\d\d$/, 'Enter a time.'),
    calling_enabled: z.boolean(),
    campaigns_enabled: z.boolean(),
    daily_call_cap: whole('The daily limit', 1, DAILY_CAP_MAX),
    max_call_minutes: whole('The longest call', MINUTES_MIN, MINUTES_MAX),
    monthly_spend_cap_rupees: z
      .string()
      .trim()
      .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) <= SPEND_CAP_MAX_RUPEES), {
        message: 'Enter whole rupees, or leave it empty for no limit.',
      }),
  })
  .superRefine((v, ctx) => {
    if (v.calling_window_start < EARLIEST)
      ctx.addIssue({
        code: 'custom',
        path: ['calling_window_start'],
        message: `Calls may not start before ${EARLIEST} (TRAI).`,
      })
    if (v.calling_window_end > LATEST)
      ctx.addIssue({
        code: 'custom',
        path: ['calling_window_end'],
        message: `Calls must end by ${LATEST} (TRAI).`,
      })
    if (v.calling_window_start >= v.calling_window_end)
      ctx.addIssue({
        code: 'custom',
        path: ['calling_window_end'],
        message: 'The end must be later than the start.',
      })
  })

type Values = z.infer<typeof schema>

const FIELDS = {
  default_caller_id: 'default_caller_id',
  calling_window_start: 'calling_window_start',
  calling_window_end: 'calling_window_end',
  daily_call_cap: 'daily_call_cap',
  max_call_seconds: 'max_call_minutes',
  monthly_spend_cap_paise: 'monthly_spend_cap_rupees',
} as const

function values(b: Business): Values {
  return {
    default_caller_id: b.default_caller_id ?? '',
    calling_window_start: b.calling_window_start,
    calling_window_end: b.calling_window_end,
    calling_enabled: b.calling_enabled,
    campaigns_enabled: Boolean(b.campaigns_enabled),
    daily_call_cap: String(b.daily_call_cap),
    max_call_minutes: String(Math.round(b.max_call_seconds / 60)),
    monthly_spend_cap_rupees:
      b.monthly_spend_cap_paise === null ? '' : String(Math.floor(b.monthly_spend_cap_paise / 100)),
  }
}

function body(v: Values) {
  return {
    default_caller_id: v.default_caller_id || null,
    calling_window_start: v.calling_window_start,
    calling_window_end: v.calling_window_end,
    calling_enabled: v.calling_enabled,
    campaigns_enabled: v.campaigns_enabled,
    daily_call_cap: Number(v.daily_call_cap),
    max_call_seconds: Number(v.max_call_minutes) * 60,
    monthly_spend_cap_paise:
      v.monthly_spend_cap_rupees === '' ? null : Number(v.monthly_spend_cap_rupees) * 100,
  }
}

/** Form field → the API fields it sends, to PATCH only what changed. */
const SENDS: Record<keyof Values, keyof ReturnType<typeof body>> = {
  default_caller_id: 'default_caller_id',
  calling_window_start: 'calling_window_start',
  calling_window_end: 'calling_window_end',
  calling_enabled: 'calling_enabled',
  campaigns_enabled: 'campaigns_enabled',
  daily_call_cap: 'daily_call_cap',
  max_call_minutes: 'max_call_seconds',
  monthly_spend_cap_rupees: 'monthly_spend_cap_paise',
}

export function TelephonySection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const after = useAfterSave(business, 'telephony')
  const callerIds = useQuery({
    queryKey: businessKeys.callerIds,
    queryFn: ({ signal }) => api.get('/admin/caller-ids', { signal }),
  })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: values(business) })
  const adopt = useCallback((b: Business) => form.reset(values(b)), [form])
  const { baseRef: base, remember } = useBaseline(business, form.formState.isDirty, adopt)
  const save = useMutation({
    mutationFn: (v: Values) => {
      const dirty = form.formState.dirtyFields
      const sent = Object.fromEntries(
        (Object.keys(SENDS) as Array<keyof Values>)
          .filter((name) => dirty[name])
          .map((name) => [SENDS[name], true]),
      )
      return api.patch('/admin/businesses/{business_id}', changedOnly(body(v), sent), {
        path: { business_id: business.id },
        headers: ifMatch(base.current),
      })
    },
    onSuccess: (updated) => {
      remember(updated)
      form.reset(values(updated))
      after.saved('Telephony and limits saved', updated)
    },
    onError: (error) => applyFieldErrors(form, error, FIELDS),
  })
  const editable = can(me, 'admin:business:write')
  const errors = form.formState.errors
  const choices = callerIds.data?.items ?? []
  const current = choices.find((c) => c.id === business.default_caller_id)

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) =>
        form.formState.isDirty ? save.mutate(v) : after.saved('No changes to save'),
      )}
      className="flex max-w-form flex-col gap-5"
    >
      <h2 className="text-md font-semibold">Telephony and limits</h2>
      <CallingPausedNotice />
      <SaveError
        error={save.error}
        onReload={() => {
          save.reset()
          form.reset(values(base.current))
          after.reload()
        }}
      />
      {current && !current.is_active && (
        <Alert tone="warning" title="This caller ID is no longer in use.">
          Choose another one before the business can be approved.
        </Alert>
      )}
      <fieldset disabled={!editable} className="flex flex-col gap-5">
        <Field
          label="Caller ID"
          hint={
            callerIds.isError
              ? 'The list of caller IDs could not be loaded. Reload the page to try again.'
              : callerIds.data && choices.length === 0
                ? 'No caller IDs yet: they are read from the telephony account when the server is released.'
                : 'The number customers see when the agent calls.'
          }
          error={errors.default_caller_id?.message}
        >
          {(control) => (
            <Select {...control} {...form.register('default_caller_id')}>
              <option value="">None chosen</option>
              {choices
                .filter((c) => c.is_active || c.id === business.default_caller_id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.phone_e164}){c.is_active ? '' : ', no longer in use'}
                  </option>
                ))}
            </Select>
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Calls from"
            hint={`${EARLIEST} at the earliest, India time.`}
            error={errors.calling_window_start?.message}
          >
            {(control) => (
              <Input {...control} {...form.register('calling_window_start')} type="time" />
            )}
          </Field>
          <Field
            label="Calls until"
            hint={`${LATEST} at the latest.`}
            error={errors.calling_window_end?.message}
          >
            {(control) => (
              <Input {...control} {...form.register('calling_window_end')} type="time" />
            )}
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Calls per day"
            hint={`At most ${DAILY_CAP_MAX.toLocaleString('en-IN')}.`}
            error={errors.daily_call_cap?.message}
          >
            {(control) => (
              <Input {...control} {...form.register('daily_call_cap')} inputMode="numeric" />
            )}
          </Field>
          <Field
            label="Longest call, in minutes"
            hint={`${MINUTES_MIN} to ${MINUTES_MAX}. The call ends politely at this length.`}
            error={errors.max_call_minutes?.message}
          >
            {(control) => (
              <Input {...control} {...form.register('max_call_minutes')} inputMode="numeric" />
            )}
          </Field>
        </div>
        <Field
          label="Monthly spend limit, in rupees"
          optional
          hint="Leave empty for no limit."
          error={errors.monthly_spend_cap_rupees?.message}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('monthly_spend_cap_rupees')}
              inputMode="numeric"
              placeholder="5000"
            />
          )}
        </Field>
        <Switch
          label="Calling is on for this business"
          hint="Turn this off to stop new calls at once, without suspending the business. A call already running finishes."
          field={form.register('calling_enabled')}
        />
        {/* The website is released before the server: an older server has no such field. */}
        {'campaigns_enabled' in business && (
          <Switch
            label="The owner may call contact lists"
            hint="The owner can upload a CSV file and call everybody on it. Turning this off stops lists being called now."
            field={form.register('campaigns_enabled')}
          />
        )}
      </fieldset>
      {editable && (
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={save.isPending}>
            {after.submitLabel}
          </Button>
        </div>
      )}
      <UnsavedChangesGuard dirty={form.formState.isDirty && !save.isPending} />
    </form>
  )
}

type SwitchProps = { label: string; hint: string; field: UseFormRegisterReturn }

function Switch({ label, hint, field }: SwitchProps) {
  const id = useId()
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        aria-describedby={`${id}-hint`}
        {...field}
        className="mt-0.5 size-4 accent-accent"
      />
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <p id={`${id}-hint`} className="text-sm text-text-muted">
          {hint}
        </p>
      </div>
    </div>
  )
}
