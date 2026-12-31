// A list being called: how far it is, who was reached, and pause, resume or cancel.
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { errorMessage, isApiError } from '../../api/errors'
import type { Campaign } from '../../api/types'
import {
  Alert,
  Button,
  ConfirmDialog,
  ErrorState,
  NotFound,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { formatCallTime } from '../calls/call-format'
import { OWNER_LINK } from '../owner-text'
import { Panel } from '../Panel'
import { CampaignCalls } from './CampaignCalls'
import { campaignLabel, count, doneCount, HELD_BACK } from './campaign-text'
import { useCampaign, useChangeCampaign } from './list-queries'

export function CampaignPage() {
  const { campaignId = '' } = useParams()
  const campaign = useCampaign(campaignId)
  const slow = useDelayedFlag(campaign.isPending)
  return (
    <>
      <Link to="/lists" className={OWNER_LINK}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        All lists
      </Link>
      {campaign.data ? (
        <CampaignDetail campaign={campaign.data} />
      ) : campaign.isPending ? (
        slow && <Skeleton className="h-64 w-full" />
      ) : isApiError(campaign.error, 'NOT_FOUND') ? (
        <NotFound what="page" />
      ) : (
        <ErrorState
          message={errorMessage(campaign.error)}
          onRetry={() => void campaign.refetch()}
          retrying={campaign.isFetching}
        />
      )}
    </>
  )
}

function CampaignDetail({ campaign }: { campaign: Campaign }) {
  const { text, tone } = campaignLabel(campaign)
  return (
    <>
      <PageHeader
        title={campaign.name}
        description={`Started ${formatCallTime(campaign.created_at)}`}
        app={OWNER_APP_NAME}
        actions={campaign.poll_after_ms !== null && <Controls campaign={campaign} />}
      />
      {campaign.held_back !== null && (
        <Alert tone="warning" title="Nobody is being called right now">
          <p>{HELD_BACK[campaign.held_back]}</p>
        </Alert>
      )}
      <Panel title="Progress" action={<StatusBadge tone={tone}>{text}</StatusBadge>}>
        <Progress campaign={campaign} />
      </Panel>
      <CampaignCalls campaign={campaign} />
    </>
  )
}

function Progress({ campaign: c }: { campaign: Campaign }) {
  const done = doneCount(c)
  const figures: [string, number][] = [
    ['Reached', c.reached],
    ['Not reached', c.not_reached],
    ['Still to call', c.waiting + c.calling],
    ...(c.left_out > 0 ? [['Do not want calls', c.left_out] as [string, number]] : []),
    ...(c.not_called > 0 ? [['Not called', c.not_called] as [string, number]] : []),
  ]
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <progress
          aria-label="Customers done"
          value={done}
          max={c.contact_count}
          className="h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-subtle [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-subtle [&::-webkit-progress-value]:bg-accent"
        />
        <p className="text-sm text-text-muted tabular-nums">
          {done.toLocaleString('en-IN')} of {count(c.contact_count, 'customer')} done
        </p>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3">
        {figures.map(([name, value]) => (
          <div key={name} className="flex flex-col gap-0.5">
            <dt className="text-sm text-text-muted">{name}</dt>
            <dd className="text-md font-semibold tabular-nums">{value.toLocaleString('en-IN')}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

function Controls({ campaign }: { campaign: Campaign }) {
  const change = useChangeCampaign(campaign.id)
  const [confirming, setConfirming] = useState(false)
  const next = campaign.status === 'paused' ? 'resume' : 'pause'
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button onClick={() => setConfirming(true)}>Stop calling</Button>
        <Button
          variant={next === 'resume' ? 'primary' : undefined}
          loading={change.isPending && !confirming}
          onClick={() => change.mutate(next)}
        >
          {next === 'resume' ? 'Resume' : 'Pause'}
        </Button>
      </div>
      {change.isError && !confirming && (
        <p role="alert" className="text-sm text-danger-fg">
          {errorMessage(change.error)}
        </p>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => {
          setConfirming(open)
          change.reset()
        }}
        title={`Stop calling "${campaign.name}"?`}
        description={`${count(campaign.waiting, 'customer')} will not be called. This cannot be undone. A call already going on finishes.`}
        confirmLabel="Stop calling"
        pending={change.isPending}
        onConfirm={() => change.mutate('cancel', { onSuccess: () => setConfirming(false) })}
      >
        {change.isError && <Alert tone="danger" title={errorMessage(change.error)} />}
      </ConfirmDialog>
    </div>
  )
}
