// The owner's home: start a call and follow it, with the credits, this month and the latest
// calls beside it. Each part loads and fails on its own; the call form never waits for them.
import { OWNER_APP_NAME, PageHeader } from '../components/ui'
import { useCurrentUser } from '../features/session/current-user'
import { CallArea } from './calls/CallArea'
import { RecentCalls } from './calls/RecentCalls'
import { NoBusiness } from './NoBusiness'
import { activeBusiness } from './owner-session'
import { ThisMonth } from './ThisMonth'
import { Credits } from './UsageBalance'

export function OverviewPage() {
  const business = activeBusiness(useCurrentUser())
  return (
    <>
      <PageHeader title="Overview" app={OWNER_APP_NAME} />
      {business ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <CallArea businessName={business.display_name} />
          </div>
          <div className="grid min-w-0 items-start gap-6 md:grid-cols-2 xl:grid-cols-1">
            <Credits />
            <ThisMonth />
          </div>
          <div className="min-w-0 xl:col-span-2">
            <RecentCalls />
          </div>
        </div>
      ) : (
        <NoBusiness />
      )}
    </>
  )
}
