import { Link } from 'react-router'
import { errorMessage } from '../api/errors'
import { Button, Skeleton } from '../components/ui'
import { currentMonth, formatMonth } from '../lib/billing'
import { useSummary } from './billing/billing-queries'
import { OWNER_LINK } from './owner-text'
import { Panel } from './Panel'
import { MonthFigures } from './UsageMonth'

export function ThisMonth() {
  const month = currentMonth()
  const summary = useSummary(month)
  return (
    <Panel
      title={formatMonth(month)}
      action={
        <Link to="/usage" className={OWNER_LINK}>
          See usage
        </Link>
      }
    >
      {summary.data ? (
        <MonthFigures summary={summary.data} />
      ) : summary.isError ? (
        <div className="flex flex-col items-start gap-2 text-sm">
          <p className="text-danger-fg">{errorMessage(summary.error)}</p>
          <Button size="sm" loading={summary.isFetching} onClick={() => void summary.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
    </Panel>
  )
}
