// Account: the business this session works for, the owner's own details, how they log
// in, a new password, and logging out (Phase 3 F-2). Details are changed by Savioo
// staff, so the page shows them without edit controls.
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { api } from '../api/client'
import { errorMessage, isApiError } from '../api/errors'
import type { Me, OwnerAccount } from '../api/types'
import {
  Alert,
  Button,
  ErrorState,
  Field,
  OWNER_APP_NAME,
  PageHeader,
  PasswordInput,
  Select,
  Skeleton,
  useToast,
} from '../components/ui'
import { PASSWORD_MAX, PASSWORD_MIN } from '../features/auth/auth-format'
import { useCurrentUser } from '../features/session/current-user'
import { sessionKeys, useLogout } from '../features/session/session'
import { formatPhone } from '../lib/format'
import { useDelayedFlag } from '../lib/useDelayedFlag'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'
import { OWNER_HELP } from './owner-text'

const accountKey = ['owner', 'account'] as const

export function AccountPage() {
  const me = useCurrentUser()
  const logout = useLogout()
  const account = useQuery({
    queryKey: accountKey,
    queryFn: ({ signal }) => api.get('/me/account', { signal }),
  })
  return (
    <>
      <PageHeader title="Account" app={OWNER_APP_NAME} />
      <BusinessSection me={me} />
      <AccountDetails account={account} />
      <Section title="Log out">
        <p className="text-text-muted">{OWNER_HELP}</p>
        <Button
          size="lg"
          className="self-start"
          loading={logout.isPending}
          onClick={() => logout.mutate()}
        >
          Log out
        </Button>
      </Section>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = `section-${title.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t border-border pt-6">
      <h2 id={id} className="text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-sm text-text-muted">{term}</dt>
          <dd className="-mt-2 min-w-0 break-words sm:mt-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

// --- business ----------------------------------------------------------------------------

function BusinessSection({ me }: { me: Me }) {
  const business = activeBusiness(me)
  return (
    <Section title="Business">
      {business ? (
        <Details
          rows={[
            ['Name', business.display_name],
            [
              'Code',
              <span key="code" className="font-mono text-sm">
                {business.code}
              </span>,
            ],
          ]}
        />
      ) : (
        <NoBusiness />
      )}
      {me.businesses.length > 1 && <SwitchBusiness me={me} />}
    </Section>
  )
}

/** Owners of several businesses work on one at a time; calls and history follow it. */
function SwitchBusiness({ me }: { me: Me }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [chosen, setChosen] = useState(me.active_business_id ?? me.businesses[0]!.id)
  const change = useMutation({
    mutationFn: (businessId: string) => api.put('/me/business', { business_id: businessId }, {}),
    onSuccess: (updated) => {
      api.setSession(updated)
      queryClient.setQueryData(sessionKeys.me, updated)
      // Everything else on screen belonged to the previous business.
      void queryClient.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== sessionKeys.me[0],
      })
      toast({ title: `Now working on ${activeBusiness(updated)?.display_name ?? 'it'}` })
    },
  })
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(event) => {
        event.preventDefault()
        change.mutate(chosen)
      }}
    >
      <div className="sm:flex-1">
        <Field label="Work on">
          {(control) => (
            <Select {...control} value={chosen} onChange={(e) => setChosen(e.target.value)}>
              {me.businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.display_name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <Button type="submit" loading={change.isPending} disabled={chosen === me.active_business_id}>
        Switch business
      </Button>
      {change.isError && <Alert tone="danger" title={errorMessage(change.error)} />}
    </form>
  )
}

// --- the owner ---------------------------------------------------------------------------

type AccountQuery = ReturnType<typeof useQuery<OwnerAccount>>

function AccountDetails({ account }: { account: AccountQuery }) {
  const slow = useDelayedFlag(account.isPending)
  if (account.isPending) {
    return slow ? (
      <Section title="Your details">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-5 w-64" />
      </Section>
    ) : null
  }
  if (account.isError) {
    return (
      <Section title="Your details">
        <ErrorState
          message={errorMessage(account.error)}
          requestId={isApiError(account.error) ? (account.error.requestId ?? undefined) : undefined}
          onRetry={() => void account.refetch()}
          retrying={account.isFetching}
        />
      </Section>
    )
  }
  const a = account.data
  return (
    <>
      <Section title="Your details">
        <Details
          rows={[
            ['Name', a.display_name],
            ['Email', a.email ?? 'None'],
            ['Mobile', a.phone_e164 ? formatPhone(a.phone_e164) : 'None'],
          ]}
        />
        <p className="text-sm text-text-muted">To change these, ask your Savioo contact.</p>
      </Section>
      <Section title="How you log in">
        <Details
          rows={[
            ['Password', a.password_set ? 'Set' : 'Not set'],
            [
              'Google',
              a.google_linked
                ? 'Linked'
                : `Not linked. To link it, choose Continue with Google when you log in, with the Google account for ${a.email ?? 'your email'}.`,
            ],
          ]}
        />
      </Section>
      <PasswordSection account={a} />
    </>
  )
}

// --- password ----------------------------------------------------------------------------

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)
const schema = z.object({ current: z.string().max(PASSWORD_MAX), next: newPassword })
type Values = z.infer<typeof schema>

function PasswordSection({ account }: { account: OwnerAccount }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [failure, setFailure] = useState<string | null>(null)
  // Without a password yet (Google only), the session alone may set the first one.
  const needsCurrent = account.password_set
  const form = useForm<Values>({
    resolver: zodResolver(
      needsCurrent
        ? schema.extend({ current: z.string().min(1, 'Enter your current password.') })
        : schema,
    ),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { current: '', next: '' },
  })
  const change = useMutation({
    mutationFn: (values: Values) =>
      api.post('/me/password', {
        current_password: needsCurrent ? values.current : null,
        new_password: values.next,
      }),
  })

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      await change.mutateAsync(values)
    } catch (error) {
      const fields = isApiError(error, 'VALIDATION_FAILED') ? error.fieldErrors : {}
      if (fields.current_password) {
        form.setError('current', { message: fields.current_password })
        form.setFocus('current')
      } else if (fields.new_password) {
        form.setError('next', { message: fields.new_password })
        form.setFocus('next')
      } else {
        setFailure(errorMessage(error))
      }
      return
    }
    form.reset()
    void queryClient.invalidateQueries({ queryKey: accountKey })
    toast({
      title: needsCurrent ? 'Password changed' : 'Password set',
      description: 'Your other devices are logged out.',
    })
  })

  return (
    <Section title={needsCurrent ? 'Change password' : 'Set a password'}>
      {!needsCurrent && (
        <p className="text-text-muted">
          Then you can also log in with your email and this password.
        </p>
      )}
      {failure && <Alert tone="danger" title={failure} />}
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Lets password managers save the new password under the right email. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={account.email ?? ''}
          readOnly
          hidden
        />
        {needsCurrent && (
          <Field label="Current password" error={form.formState.errors.current?.message}>
            {(control) => (
              <PasswordInput
                {...control}
                {...form.register('current')}
                autoComplete="current-password"
              />
            )}
          </Field>
        )}
        <Field
          label="New password"
          hint={`At least ${PASSWORD_MIN} characters`}
          error={form.formState.errors.next?.message}
        >
          {(control) => (
            <PasswordInput {...control} {...form.register('next')} autoComplete="new-password" />
          )}
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="self-start"
          loading={change.isPending}
        >
          {needsCurrent ? 'Change password' : 'Set password'}
        </Button>
      </form>
    </Section>
  )
}
