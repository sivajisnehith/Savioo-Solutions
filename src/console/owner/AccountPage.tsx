import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client.ts'
import { Button, OWNER_APP_NAME, PageHeader } from '../components/ui/index.ts'
import { useCurrentUser } from '../features/session/current-user.ts'
import { useLogout } from '../features/session/session.ts'
import { OWNER_HELP } from './owner-text.ts'
import { BusinessSection } from './AccountBusiness.tsx'
import { AccountDetails } from './AccountDetails.tsx'
import { Section } from './AccountSection.tsx'
import { accountKey } from './account-query.ts'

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
