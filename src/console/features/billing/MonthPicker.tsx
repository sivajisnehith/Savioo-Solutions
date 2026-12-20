// Steps between calendar months (India time). No later month than the current one: there
// is nothing to show there yet.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../components/ui'
import { currentMonth, formatMonth, shiftMonth, type Month } from '../../lib/billing'

export function MonthPicker({
  month,
  onChange,
  headingLevel = 2,
}: {
  month: Month
  onChange: (month: Month) => void
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const latest = month >= currentMonth()
  return (
    <div className="flex items-center gap-2">
      <IconButton
        label="Earlier month"
        icon={<ChevronLeft aria-hidden="true" className="size-4" />}
        onClick={() => onChange(shiftMonth(month, -1))}
      />
      <Heading className="min-w-36 text-center text-md font-semibold" aria-live="polite">
        {formatMonth(month)}
      </Heading>
      {latest ? (
        <span aria-hidden="true" className="size-8" />
      ) : (
        <IconButton
          label="Later month"
          icon={<ChevronRight aria-hidden="true" className="size-4" />}
          onClick={() => onChange(shiftMonth(month, 1))}
        />
      )}
    </div>
  )
}
