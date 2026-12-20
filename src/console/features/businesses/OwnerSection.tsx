// The person who owns the business. Identified by their mobile number: a number already
// on file is the same person, who may own several businesses. Below the form, their access
// to the owner app and a setup link to send them (OwnerAccess).
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { api } from '../../api/client'
import { errorMessage, isApiError } from '../../api/errors'
import type { Owner } from '../../api/types'
import { Alert, Button, ErrorState, Field, Input, Skeleton, useToast } from '../../components/ui'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { useBusinessContext } from './business-context'
import { applyFieldErrors, useAfterSave } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { OwnerAccess } from './OwnerAccess'
import { businessKeys } from './queries'

const NAME_MAX = 100
const EMAIL_MAX = 254

const schema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Enter the owner's name.")
    .max(NAME_MAX, `At most ${NAME_MAX} characters.`),
  phone: z
    .string()
    .trim()
    .refine((v) => /^(\+?91|0)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '')), {
      message: 'Enter an Indian mobile number, for example 98765 43210.',
    }),
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Enter an email address like name@example.com, or leave it empty.',
    }),
})

type Values = z.infer<typeof schema>

const FIELDS = { display_name: 'display_name', phone: 'phone', email: 'email' } as const

function values(owner: Owner | null): Values {
  return {
    display_name: owner?.display_name ?? '',
    phone: owner?.phone_e164 ?? '',
    email: owner?.email ?? '',
  }
}

type OnFile = { name?: string; email?: string }

function onFileOf(error: unknown): OnFile | null {
  if (!isApiError(error, 'INVALID_STATE')) return null
  const raw = error.details.on_file
  if (typeof raw !== 'object' || raw === null) return null
  const { name, email } = raw as Record<string, unknown>
  return {
    ...(typeof name === 'string' ? { name } : {}),
    ...(typeof email === 'string' ? { email } : {}),
  }
}

export function OwnerSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const toast = useToast()
  const after = useAfterSave(business, 'owner')
  const owner = useQuery({
    queryKey: businessKeys.owner(business.id),
    queryFn: ({ signal }) =>
      api.get('/admin/businesses/{business_id}/owner', {
        path: { business_id: business.id },
        signal,
      }),
  })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: values(null) })
  const loaded = owner.data?.owner ?? null
  const { isDirty } = form.formState
  useEffect(() => {
    if (owner.data && !isDirty) form.reset(values(owner.data.owner))
  }, [owner.data, isDirty, form])

  const save = useMutation({
    mutationFn: (v: Values) =>
      api.post(
        '/admin/businesses/{business_id}/owner',
        { display_name: v.display_name, phone: v.phone, email: v.email || null },
        { path: { business_id: business.id } },
      ),
    onSuccess: (result) => {
      form.reset(values(result.owner))
      if (result.reused_existing_owner && result.changed && result.owner.business_count > 1)
        toast({
          title: 'Owner set',
          description: `${result.owner.display_name} now owns ${result.owner.business_count} businesses.`,
        })
      after.saved(result.changed ? 'Owner saved' : 'No changes to save')
    },
    onError: (error) => applyFieldErrors(form, error, FIELDS),
  })
  const onFile = onFileOf(save.error)
  const editable = can(me, 'admin:business:write')

  if (owner.isError)
    return (
      <ErrorState
        message={errorMessage(owner.error)}
        requestId={isApiError(owner.error) ? (owner.error.requestId ?? undefined) : undefined}
        onRetry={() => void owner.refetch()}
      />
    )
  if (!owner.data) return <Skeleton className="h-48 w-full max-w-form" />

  return (
    <div className="flex flex-col gap-8">
      <form
        noValidate
        onSubmit={form.handleSubmit((v) =>
          isDirty || !loaded ? save.mutate(v) : after.saved('No changes to save'),
        )}
        className="flex max-w-form flex-col gap-5"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-md font-semibold">Owner</h2>
          <p className="text-text-muted">
            The person responsible for the business. They start calls and read how they went in the
            owner app, logging in with their email.
          </p>
        </div>
        {onFile ? (
          <Alert
            tone="warning"
            title="This mobile number already belongs to an owner with other details."
            action={
              <Button
                onClick={() => {
                  if (onFile.name) form.setValue('display_name', onFile.name, { shouldDirty: true })
                  if (onFile.email) form.setValue('email', onFile.email, { shouldDirty: true })
                  save.reset()
                }}
              >
                Use the details on file
              </Button>
            }
          >
            On file:{' '}
            {[onFile.name && `name ${onFile.name}`, onFile.email && `email ${onFile.email}`]
              .filter(Boolean)
              .join(', ')}
            . Changing them here would also change their other businesses; use another number for a
            different person.
          </Alert>
        ) : (
          <SaveError error={save.error} onReload={() => void owner.refetch()} />
        )}
        {loaded && loaded.business_count > 1 && (
          <p className="text-sm text-text-muted">
            {loaded.display_name} owns {loaded.business_count} businesses.
          </p>
        )}
        <fieldset disabled={!editable} className="flex flex-col gap-5">
          <Field label="Name" error={form.formState.errors.display_name?.message}>
            {(control) => (
              <Input {...control} {...form.register('display_name')} autoComplete="off" />
            )}
          </Field>
          <Field
            label="Mobile number"
            hint="An Indian mobile. It identifies the person across businesses."
            error={form.formState.errors.phone?.message}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="off"
              />
            )}
          </Field>
          <Field label="Email" optional error={form.formState.errors.email?.message}>
            {(control) => (
              <Input {...control} {...form.register('email')} type="email" autoComplete="off" />
            )}
          </Field>
        </fieldset>
        {editable && (
          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={save.isPending}>
              {after.wizard ? 'Save and continue' : loaded ? 'Save owner' : 'Set owner'}
            </Button>
          </div>
        )}
        <UnsavedChangesGuard dirty={isDirty && !save.isPending} />
      </form>
      {loaded && <OwnerAccess businessId={business.id} owner={loaded} editable={editable} />}
    </div>
  )
}
