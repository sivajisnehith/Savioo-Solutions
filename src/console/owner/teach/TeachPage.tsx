// Teach: give the agent new facts, check them, and see everything it knows.
import { Download } from 'lucide-react'
import { errorMessage } from '../../api/errors'
import type { Known, Teaching } from '../../api/types'
import {
  Alert,
  Button,
  buttonClasses,
  EmptyState,
  ErrorState,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
  Spinner,
} from '../../components/ui'
import { useCurrentUser } from '../../features/session/current-user'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { NoBusiness } from '../NoBusiness'
import { activeBusiness } from '../owner-session'
import { KnownFacts } from './KnownFacts'
import { ReviewFacts } from './ReviewFacts'
import { useDiscard, useKnown, useTeachings } from './teach-queries'
import { teachingName } from './teach-text'
import { TeachForm } from './TeachForm'

// What an owner should have ready before the agent starts calling; a file in public/.
const AGENT_GUIDE = '/savioo-agent-guide.docx'

export function TeachPage() {
  const hasBusiness = activeBusiness(useCurrentUser()) !== null
  return (
    <>
      <PageHeader
        title="Teach"
        description="Tell your agent about your business by text, photo, voice note or web page."
        app={OWNER_APP_NAME}
        actions={
          <a href={AGENT_GUIDE} download className={buttonClasses('secondary')}>
            <Download aria-hidden="true" className="size-4" />
            Download guide (Word)
          </a>
        }
      />
      {hasBusiness ? <Teach /> : <NoBusiness />}
    </>
  )
}

function Teach() {
  const known = useKnown()
  const slow = useDelayedFlag(known.isPending)
  if (known.isPending) return slow && <Skeleton className="h-64 w-full" />
  if (known.isError)
    return (
      <ErrorState
        message={errorMessage(known.error)}
        onRetry={() => void known.refetch()}
        retrying={known.isFetching}
      />
    )
  if (known.data === null)
    return (
      <EmptyState title="Teaching is not available yet.">
        Ask your Savioo contact to add new information for now.
      </EmptyState>
    )
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <TeachForm />
        <Lessons headings={known.data.headings} />
      </div>
      <div className="min-w-0 xl:sticky xl:top-6">
        <KnownFacts known={known.data} />
      </div>
    </div>
  )
}

function Lessons({ headings }: Pick<Known, 'headings'>) {
  const teachings = useTeachings()
  if (teachings.isError) return <Alert tone="danger" title={errorMessage(teachings.error)} />
  return teachings.data?.items.map((teaching) => {
    if (teaching.status === 'reading') return <Reading key={teaching.id} teaching={teaching} />
    if (teaching.status === 'ready')
      return <ReviewFacts key={teaching.id} teaching={teaching} headings={headings} />
    return teaching.status === 'failed' && <Failed key={teaching.id} teaching={teaching} />
  })
}

function Reading({ teaching }: { teaching: Teaching }) {
  return (
    <output className="flex items-center gap-3 rounded-lg border border-border bg-surface p-4">
      <Spinner />
      <span className="min-w-0 break-words">Reading {teachingName(teaching)}</span>
    </output>
  )
}

function Failed({ teaching }: { teaching: Teaching }) {
  const discard = useDiscard(teaching.id)
  return (
    <Alert
      tone="warning"
      title={teaching.problem ?? 'This could not be read.'}
      action={
        <Button size="sm" loading={discard.isPending} onClick={() => discard.mutate()}>
          Close
        </Button>
      }
    >
      <p className="break-words">{teachingName(teaching)}</p>
    </Alert>
  )
}
