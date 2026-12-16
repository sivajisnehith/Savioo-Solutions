import { Link } from 'react-router'
import { CircleCheck, CircleDashed } from 'lucide-react'
import type { Business, Readiness } from '../../api/types.ts'
import { Skeleton } from '../../components/ui/index.ts'
import { sectionForCheck, sectionHref } from './sections.ts'

const CHECK_LABELS: Record<string, string> = {
  profile_complete: 'Business details are complete',
  caller_id_assigned: 'A caller ID is chosen',
  agent_published: 'An agent profile is published',
  knowledge_published: 'A knowledge brief is published',
  rate_plan_assigned: 'A rate plan is assigned',
  owner_present: 'The owner is added',
}

export function ReadinessList({
  business,
  readiness,
}: {
  readonly business: Business
  readonly readiness?: Readiness
}) {
  if (!readiness) return <Skeleton className="h-40 w-full max-w-form" />
  return (
    <ul className="flex flex-col divide-y divide-border rounded-md border border-border bg-surface">
      {readiness.checks.map((check) => {
        const section = sectionForCheck(check.key)
        return (
          <li key={check.key} className="flex flex-wrap items-start gap-3 px-3 py-2.5">
            {check.ok ? (
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 text-success-fg" />
            ) : (
              <CircleDashed aria-hidden="true" className="mt-0.5 size-4 text-text-muted" />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <span>
                {CHECK_LABELS[check.key] ?? check.key}
                <span className="sr-only">{check.ok ? ': done' : ': to do'}</span>
              </span>
              {!check.ok && check.hint && (
                <span className="text-sm text-text-muted">{check.hint}</span>
              )}
            </div>
            {!check.ok && section && (
              <Link
                to={sectionHref(business.id, section.path)}
                className="inline-flex min-h-7 items-center text-sm font-medium text-link hover:underline"
              >
                Go to {section.label.toLowerCase()}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
