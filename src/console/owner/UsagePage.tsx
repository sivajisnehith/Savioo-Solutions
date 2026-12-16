import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { OWNER_APP_NAME, PageHeader } from '../components/ui/index.ts'
import { useCurrentUser } from '../features/session/current-user.ts'
import { currentMonth, monthOrCurrent } from '../lib/billing.ts'
import { RechargeDialog } from './billing/RechargeDialog.tsx'
import { RechargeStatus } from './billing/RechargeStatus.tsx'
import { NoBusiness } from './NoBusiness.tsx'
import { activeBusiness } from './owner-session.ts'
import { Balance } from './UsageBalance.tsx'
import { MonthSection } from './UsageMonth.tsx'
import { Recharges } from './UsageRecharges.tsx'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function UsagePage() {
  const me = useCurrentUser()
  return (
    <>
      <PageHeader
        title="Usage and credits"
        description="What your calls cost and the credits you have left. Times are in IST."
        app={OWNER_APP_NAME}
      />
      {activeBusiness(me) ? <Usage /> : <NoBusiness />}
    </>
  )
}

function Usage() {
  const me = useCurrentUser()
  const [params, setParams] = useSearchParams()
  const thisMonth = currentMonth()
  const month = monthOrCurrent(params.get('month'))
  const rechargeId = params.get('recharge')
  const [buying, setBuying] = useState(false)

  function update(change: (next: URLSearchParams) => void) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        change(next)
        return next
      },
      { replace: true },
    )
  }

  return (
    <>
      {rechargeId && UUID.test(rechargeId) && (
        <RechargeStatus
          id={rechargeId}
          // Razorpay adds its own parameters to the return address; drop them too.
          onDismiss={() => setParams(month === thisMonth ? {} : { month }, { replace: true })}
        />
      )}
      <Balance
        canRecharge={me.permissions.includes('billing:recharge')}
        onRecharge={() => setBuying(true)}
      />
      <RechargeDialog open={buying} onOpenChange={setBuying} />
      <MonthSection
        month={month}
        latest={month === thisMonth}
        onMonth={(next) =>
          update((p) => (next === thisMonth ? p.delete('month') : p.set('month', next)))
        }
      />
      <Recharges />
    </>
  )
}
