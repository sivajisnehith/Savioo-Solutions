import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { errorMessage } from '../../api/errors'
import type { CallType, ContactListDetail, ListEstimate } from '../../api/types'
import { Alert, Button, Field, Select, Skeleton } from '../../components/ui'
import { useCurrentUser } from '../../features/session/current-user'
import { CALL_TYPE_LABEL, CALL_TYPES } from '../../lib/call-types'
import { currentMonth, formatRupees } from '../../lib/billing'
import { useSummary } from '../billing/billing-queries'
import { activeBusiness } from '../owner-session'
import { Panel } from '../Panel'
import { count } from './campaign-text'
import { useEstimate, useStartCampaign } from './list-queries'

export function StartCalling({ list }: { list: ContactListDetail }) {
  const navigate = useNavigate()
  const errorId = useId()
  const business = activeBusiness(useCurrentUser())?.display_name ?? 'your business'
  const estimate = useEstimate(list.id)
  const start = useStartCampaign(list.id)
  const [agreed, setAgreed] = useState(false)
  const [tried, setTried] = useState(false)
  // One key for this visit: a second press finds the calling already started.
  const [key] = useState(() => crypto.randomUUID())
  const [callType, setCallType] = useState<CallType | ''>('')
  const missing = tried && !agreed

  function begin() {
    setTried(true)
    if (!agreed) return
    start.mutate(
      { key, callType: callType || null },
      { onSuccess: (c) => void navigate(`/lists/calling/${c.id}`) },
    )
  }

  return (
    <Panel
      title="Call this list"
      note="Your agent calls everybody once, and once more after an hour if nobody answers."
    >
      {estimate.data ? (
        <Estimate estimate={estimate.data} />
      ) : estimate.isError ? (
        <p className="text-sm text-danger-fg">
          The cost could not be worked out. {errorMessage(estimate.error)}
        </p>
      ) : (
        <Skeleton className="h-24 w-full" />
      )}
      <Field
        label="These calls are for"
        hint="The summary of each call looks for what matters here."
      >
        {(control) => (
          <Select
            {...control}
            value={callType}
            onChange={(e) => setCallType(e.target.value as CallType | '')}
          >
            <option value="">What your agent usually calls for</option>
            {CALL_TYPES.map((type) => (
              <option key={type} value={type}>
                {CALL_TYPE_LABEL[type]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 items-start gap-3 sm:min-h-0">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? errorId : undefined}
            className="mt-0.5 size-5 shrink-0 accent-accent"
          />
          <span>These customers agreed to get a call from {business}.</span>
        </label>
        {missing && (
          <p id={errorId} className="text-sm text-danger-fg">
            Confirm that these customers agreed to be called.
          </p>
        )}
      </div>
      {start.isError && (
        <Alert tone="danger" title="Calling did not start">
          <p>{errorMessage(start.error)}</p>
        </Alert>
      )}
      <Button variant="primary" loading={start.isPending} onClick={begin} className="self-start">
        {start.isPending ? 'Starting…' : `Call ${count(list.contact_count, 'customer')}`}
      </Button>
    </Panel>
  )
}

function Estimate({ estimate }: { estimate: ListEstimate }) {
  const balance = useSummary(currentMonth()).data?.balance_paise
  const cost = estimate.highest_cost_paise
  return (
    <>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        <Fact name="Time needed">
          {estimate.days === 1 ? 'About a day' : `About ${count(estimate.days, 'day')}`}
        </Fact>
        <Fact name="Costs at most">{cost === null ? 'Free' : formatRupees(cost)}</Fact>
        {balance !== undefined && <Fact name="Credits left">{formatRupees(balance)}</Fact>}
      </dl>
      <p className="text-sm text-text-muted">
        The most it can cost is if everybody answers and talks as long as allowed. Your business can
        make {count(estimate.calls_per_day, 'call')} a day, and calls you start yourself count too.
      </p>
      {!estimate.all_in_time && (
        <Alert tone="warning" title="Not everybody will be called">
          <p>
            Calling a list stops after 7 days. Ask your Savioo contact for more calls a day, or
            upload a shorter list.
          </p>
        </Alert>
      )}
    </>
  )
}

function Fact({ name, children }: { name: string; children: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-text-muted">{name}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  )
}
