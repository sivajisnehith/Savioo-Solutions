import type { useQuery } from '@tanstack/react-query'
import { errorMessage, isApiError } from '../api/errors.ts'
import type { OwnerAccount } from '../api/types.ts'
import { ErrorState, Skeleton } from '../components/ui/index.ts'
import { formatPhone } from '../lib/format.ts'
import { useDelayedFlag } from '../lib/useDelayedFlag.ts'
import { Section, Details } from './AccountSection.tsx'
import { PasswordSection } from './AccountPassword.tsx'

type AccountQuery = ReturnType<typeof useQuery<OwnerAccount>>

export function AccountDetails({ account }: { readonly account: AccountQuery }) {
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
