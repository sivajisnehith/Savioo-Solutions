import { useState, type ReactNode } from 'react'
import { Button } from '../../components/ui/index.ts'
import { formatDateTime, formatPaise } from '../../lib/format.ts'
import { can } from '../../lib/permissions.ts'
import { useCurrentUser } from '../session/current-user.ts'
import { CallingPausedNotice } from '../system/CallingPausedNotice.tsx'
import { useCallingPaused } from '../system/calling-switch.ts'
import { useBusinessContext } from './business-context.ts'
import type { Action } from './business-actions.ts'
import { ACTIONS } from './business-actions.ts'
import { ActionDialog } from './BusinessActionDialog.tsx'
import { ReadinessList } from './BusinessReadinessList.tsx'

function Fact({ term, children }: { readonly term: string; readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-text-muted">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function OverviewSection() {
  const { business, readiness } = useBusinessContext()
  const me = useCurrentUser()
  const paused = useCallingPaused()
  const [open, setOpen] = useState<Action | null>(null)
  const available = (Object.keys(ACTIONS) as Action[]).filter(
    (a) => ACTIONS[a].from === business.status && can(me, ACTIONS[a].permission),
  )
  const onboarding = business.status === 'draft' || business.status === 'pending_review'

  return (
    <div className="flex flex-col gap-8">
      {available.length > 0 && (
        <section aria-labelledby="actions-heading" className="flex flex-col gap-3">
          <h2 id="actions-heading" className="text-md font-semibold">
            Actions
          </h2>
          {business.status === 'draft' && readiness && !readiness.ready && (
            <p className="text-text-muted">
              Complete the items below before submitting. The reviewer checks them again.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {available.map((a) => (
              <Button
                key={a}
                variant={
                  ACTIONS[a].tone === 'danger'
                    ? 'danger'
                    : a === 'send-back'
                      ? 'secondary'
                      : 'primary'
                }
                onClick={() => setOpen(a)}
              >
                {ACTIONS[a].label}
              </Button>
            ))}
          </div>
        </section>
      )}

      {(onboarding || (readiness && !readiness.ready)) && (
        <section aria-labelledby="readiness-heading" className="flex max-w-form flex-col gap-3">
          <h2 id="readiness-heading" className="text-md font-semibold">
            Readiness
          </h2>
          <ReadinessList business={business} readiness={readiness} />
        </section>
      )}

      <section aria-labelledby="settings-heading" className="flex flex-col gap-3">
        <h2 id="settings-heading" className="text-md font-semibold">
          Calling
        </h2>
        <CallingPausedNotice />
        <dl className="grid max-w-form gap-4 sm:grid-cols-2">
          <Fact term="Calling">
            {business.calling_enabled
              ? paused
                ? 'On here, paused for every business'
                : 'On'
              : 'Switched off'}
          </Fact>
          <Fact term="Hours">
            {business.calling_window_start} to {business.calling_window_end}, India time
          </Fact>
          <Fact term="Calls per day">{business.daily_call_cap}</Fact>
          <Fact term="Longest call">{Math.round(business.max_call_seconds / 60)} minutes</Fact>
          <Fact term="Monthly spend limit">
            {business.monthly_spend_cap_paise === null
              ? 'No limit'
              : formatPaise(business.monthly_spend_cap_paise)}
          </Fact>
          <Fact term="Created">{formatDateTime(business.created_at)}</Fact>
          {business.approved_at && (
            <Fact term="Approved">{formatDateTime(business.approved_at)}</Fact>
          )}
        </dl>
      </section>

      {open && <ActionDialog business={business} action={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
