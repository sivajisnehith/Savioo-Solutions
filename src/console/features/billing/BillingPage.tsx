import { useSearchParams } from 'react-router'
import { Download } from 'lucide-react'
import { buttonClasses, PageHeader } from '../../components/ui/index.ts'
import { monthOrCurrent } from '../../lib/billing.ts'
import { MonthPicker } from './MonthPicker.tsx'
import { csvHref } from './queries.ts'
import { MonthTable } from './BillingMonthTable.tsx'
import { RatePlans } from './BillingRatePlans.tsx'

export function BillingPage() {
  const [params, setParams] = useSearchParams()
  const month = monthOrCurrent(params.get('month'))
  return (
    <>
      <PageHeader
        title="Billing"
        description="What each business was charged in a month and the credits it has left. Months are in India time."
        actions={
          <a href={csvHref(month)} download className={buttonClasses('secondary')}>
            <Download aria-hidden="true" className="size-4" />
            Download CSV
          </a>
        }
      />
      <MonthPicker
        month={month}
        onChange={(next) => setParams(next === monthOrCurrent(null) ? {} : { month: next })}
      />
      <MonthTable month={month} />
      <RatePlans />
    </>
  )
}
