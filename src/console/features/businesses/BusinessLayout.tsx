// One business: its name, code and status, a notice when it was sent back or suspended,
// and tabs for its parts. Each part is a child route that reads the business from here.
import { Link, NavLink, Outlet, useParams } from 'react-router'
import { CircleCheck } from 'lucide-react'
import { errorMessage, isApiError } from '../../api/errors'
import type { Business } from '../../api/types'
import type { BusinessContext } from './business-context'
import {
  Alert,
  buttonClasses,
  CopyButton,
  ErrorState,
  Forbidden,
  NotFound,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '../../components/ui'
import { cx } from '../../lib/cx'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { useBusiness, useReadiness } from './queries'
import { SECTIONS, sectionHref } from './sections'
import { STATUS_LABELS, STATUS_TONES } from './status'

function StatusNotice({ business }: { business: Business }) {
  if (!business.status_reason) return null
  if (business.status === 'draft')
    return (
      <Alert tone="warning" title="Sent back from review">
        {business.status_reason}
      </Alert>
    )
  if (business.status === 'suspended')
    return (
      <Alert tone="warning" title="Suspended: no new calls are made">
        {business.status_reason}
      </Alert>
    )
  return null
}

function SectionTabs({ business, readiness }: BusinessContext) {
  const done = new Set(readiness?.checks.filter((c) => c.ok).map((c) => c.key))
  const showProgress = business.status === 'draft' || business.status === 'pending_review'
  const me = useCurrentUser()
  const sections = SECTIONS.filter((s) => !s.permission || can(me, s.permission))
  return (
    <nav aria-label="Business sections" className="relative overflow-x-auto border-b border-border">
      <ul className="flex gap-1">
        {sections.map((section) => {
          const complete = showProgress && section.check !== undefined && done.has(section.check)
          return (
            <li key={section.path}>
              <NavLink
                to={sectionHref(business.id, section.path)}
                end
                className={({ isActive }) =>
                  cx(
                    '-mb-px flex min-h-9 items-center gap-1.5 border-b-2 px-3 text-sm whitespace-nowrap transition-colors duration-100',
                    isActive
                      ? 'border-accent font-medium text-text'
                      : 'border-transparent text-text-muted hover:text-text',
                  )
                }
              >
                {section.label}
                {complete && (
                  <>
                    <CircleCheck aria-hidden="true" className="size-3.5 text-success-fg" />{' '}
                    <span className="sr-only">(done)</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function BusinessLayout() {
  const { businessId = '' } = useParams()
  const business = useBusiness(businessId)
  const readiness = useReadiness(businessId)
  const slow = useDelayedFlag(business.isPending)

  const back = (
    <Link to="/businesses" className={buttonClasses('secondary')}>
      Go to businesses
    </Link>
  )
  if (isApiError(business.error, 'NOT_FOUND') || isApiError(business.error, 'VALIDATION_FAILED'))
    return (
      <>
        <PageHeader title="Business not found" />
        <NotFound what="business" back={back} />
      </>
    )
  if (isApiError(business.error, 'FORBIDDEN')) return <Forbidden what="businesses" />
  if (isApiError(business.error, 'UNAUTHENTICATED')) return null
  if (business.isError)
    return (
      <ErrorState
        message={errorMessage(business.error)}
        requestId={isApiError(business.error) ? (business.error.requestId ?? undefined) : undefined}
        onRetry={() => void business.refetch()}
        retrying={business.isFetching}
      />
    )
  if (!business.data)
    return slow ? (
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-5 w-40" />
      </div>
    ) : null

  const b = business.data
  return (
    <>
      <nav aria-label="Breadcrumb" className="-mb-4 text-sm">
        <Link
          to="/businesses"
          className="inline-flex min-h-7 items-center text-link hover:underline"
        >
          Businesses
        </Link>
      </nav>
      <PageHeader
        title={b.display_name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <code className="font-mono text-sm text-text">{b.code}</code>
            <CopyButton value={b.code} label={`Copy code ${b.code}`} />
            <StatusBadge tone={STATUS_TONES[b.status]}>{STATUS_LABELS[b.status]}</StatusBadge>
          </span>
        }
      />
      <StatusNotice business={b} />
      <SectionTabs business={b} readiness={readiness.data} />
      <Outlet context={{ business: b, readiness: readiness.data } satisfies BusinessContext} />
    </>
  )
}
