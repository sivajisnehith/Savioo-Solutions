// Lists: upload names and numbers, and call everybody on a list.
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { errorMessage, isApiError } from '../../api/errors'
import type { Campaign, ContactList } from '../../api/types'
import {
  buttonClasses,
  EmptyState,
  ErrorState,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '../../components/ui'
import { useCurrentUser } from '../../features/session/current-user'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { formatCallTime } from '../calls/call-format'
import { NoBusiness } from '../NoBusiness'
import { activeBusiness } from '../owner-session'
import { campaignLabel, count, doneCount } from './campaign-text'
import { useCampaigns, useContactLists } from './list-queries'

const UPLOAD = (
  <Link to="/lists/new" className={buttonClasses('primary', 'md')}>
    Upload a list
  </Link>
)

export function ListsPage() {
  const me = useCurrentUser()
  const lists = useContactLists()
  const slow = useDelayedFlag(lists.isPending)
  const ready = lists.data?.enabled === true && lists.data.items.length > 0
  return (
    <>
      <PageHeader
        title="Lists"
        description="Upload your customers and let your agent call all of them."
        app={OWNER_APP_NAME}
        actions={ready ? UPLOAD : undefined}
      />
      {!activeBusiness(me) ? (
        <NoBusiness />
      ) : lists.isPending ? (
        slow && <Skeleton className="h-48 w-full" />
      ) : lists.isError ? (
        <ErrorState
          message={errorMessage(lists.error)}
          requestId={isApiError(lists.error) ? (lists.error.requestId ?? undefined) : undefined}
          onRetry={() => void lists.refetch()}
          retrying={lists.isFetching}
        />
      ) : (
        <Lists enabled={lists.data.enabled} lists={lists.data.items} />
      )}
    </>
  )
}

function Lists({ enabled, lists }: { enabled: boolean; lists: readonly ContactList[] }) {
  const campaigns = useCampaigns(true)
  const started = campaigns.data?.items ?? []
  return (
    <>
      {!enabled && (
        <EmptyState title="Calling a whole list is not switched on yet.">
          Ask your Savioo contact to switch it on for your business.
        </EmptyState>
      )}
      {enabled && lists.length === 0 && (
        <EmptyState title="No lists yet." action={UPLOAD}>
          Upload a CSV file with names and mobile numbers. You see what it costs before any call is
          made.
        </EmptyState>
      )}
      {started.length > 0 && (
        <Rows title="Calling">
          {started.map((c) => (
            <CampaignRow key={c.id} campaign={c} />
          ))}
        </Rows>
      )}
      {lists.length > 0 && (
        <Rows title="Your lists">
          {lists.map((list) => (
            <Row key={list.id} to={`/lists/${list.id}`} title={list.name}>
              {count(list.contact_count, 'customer')}, uploaded {formatCallTime(list.created_at)}
            </Row>
          ))}
        </Rows>
      )}
    </>
  )
}

function CampaignRow({ campaign }: { campaign: Campaign }) {
  const { text, tone } = campaignLabel(campaign)
  return (
    <Row
      to={`/lists/calling/${campaign.id}`}
      title={campaign.name}
      badge={<StatusBadge tone={tone}>{text}</StatusBadge>}
    >
      {doneCount(campaign).toLocaleString('en-IN')} of {count(campaign.contact_count, 'customer')}{' '}
      done, {campaign.reached.toLocaleString('en-IN')} reached. Started{' '}
      {formatCallTime(campaign.created_at)}
    </Row>
  )
}

function Rows({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-md font-semibold">{title}</h2>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
        {children}
      </ul>
    </section>
  )
}

type RowProps = {
  to: string
  title: string
  badge?: ReactNode
  children: ReactNode
}

function Row({ to, title, badge, children }: RowProps) {
  return (
    <li>
      <Link
        to={to}
        className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors duration-100 hover:bg-subtle"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-medium break-words">{title}</span>
          <span className="text-sm text-text-muted tabular-nums">{children}</span>
        </span>
        {badge}
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-faint" />
      </Link>
    </li>
  )
}
