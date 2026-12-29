// Test hours: our own numbers may be called at any hour, for testing. Everyone else keeps
// the business's calling hours, so no customer is rung at night.
import { useState } from 'react'
import type { TestHours } from '../../api/types'
import { Button, StatusBadge } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { TestHoursDialog } from './TestHoursDialog'

export function TestHoursCard({ hours }: { hours: TestHours }) {
  const [editing, setEditing] = useState(false)
  return (
    <section
      aria-labelledby="test-hours-title"
      className="flex max-w-form flex-col gap-4 rounded-lg border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="test-hours-title" className="text-md font-semibold">
          Test hours
        </h2>
        <StatusBadge tone={hours.enabled ? 'success' : 'neutral'}>
          {hours.enabled ? 'On' : 'Off'}
        </StatusBadge>
      </div>
      <p className="text-text-muted">
        Lets your own test numbers be called at the hours you choose. Every other number keeps the
        business’s calling hours.
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-text-muted">Hours</dt>
        <dd className="tabular-nums">{hoursText(hours)}</dd>
        <dt className="text-text-muted">Test numbers</dt>
        <dd className="tabular-nums">
          {hours.phones.length > 0 ? hours.phones.join(', ') : 'None yet'}
        </dd>
        <dt className="text-text-muted">Last change</dt>
        <dd>
          {hours.updated_at
            ? `${formatDateTime(hours.updated_at)}, by a staff member`
            : 'never changed'}
        </dd>
      </dl>
      <Button variant="secondary" className="self-start" onClick={() => setEditing(true)}>
        Edit test hours
      </Button>
      {editing && <TestHoursDialog hours={hours} onClose={() => setEditing(false)} />}
    </section>
  )
}

function hoursText({ start, end }: Pick<TestHours, 'start' | 'end'>): string {
  return `${start} to ${end}${end < start ? ' the next day' : ''}, India time`
}
