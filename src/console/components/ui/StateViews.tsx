import type { ReactNode } from 'react'
import { CopyButton } from './CopyButton'
import { Button } from './Button'

type StateProps = {
  title: string
  children?: ReactNode
  action?: ReactNode
}

/** The shared frame for "nothing to show here" states. Screens compose these instead of
 * designing their own (admin-console-ui §5). */
function StateFrame({ title, children, action, role }: StateProps & { role?: 'alert' }) {
  return (
    <div role={role} className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <p className="text-md font-semibold text-text">{title}</p>
      {children && <div className="max-w-form text-text-muted">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** First use: nothing exists yet. Offer the action that creates the first item, if allowed. */
export function EmptyState(props: StateProps) {
  return <StateFrame {...props} />
}

/** Filters matched nothing. Different from empty: the way out is clearing the filters. */
export function NoResults({ what, onClear }: { what: string; onClear?: () => void }) {
  return (
    <StateFrame
      title={`No ${what} match these filters.`}
      action={onClear && <Button onClick={onClear}>Clear filters</Button>}
    />
  )
}

export type ErrorStateProps = {
  title?: string
  message: string
  /** The request ID from the API error, so support can find it in the logs. */
  requestId?: string
  onRetry?: () => void
  retrying?: boolean
}

export function ErrorState({
  title = 'This could not be loaded',
  message,
  requestId,
  onRetry,
  retrying,
}: ErrorStateProps) {
  return (
    <StateFrame
      role="alert"
      title={title}
      action={
        onRetry && (
          <Button onClick={onRetry} loading={retrying}>
            Try again
          </Button>
        )
      }
    >
      <p>{message}</p>
      {requestId && (
        <p className="mt-2 inline-flex items-center gap-1 text-sm">
          Reference: <code className="font-mono text-text">{requestId}</code>
          <CopyButton value={requestId} label="Copy reference" />
        </p>
      )}
    </StateFrame>
  )
}

export function Forbidden({ what }: { what: string }) {
  return (
    <StateFrame title={`You don't have access to ${what}.`}>
      If you need it for your work, ask a platform admin.
    </StateFrame>
  )
}

export function NotFound({ what, back }: { what: string; back?: ReactNode }) {
  return (
    <StateFrame title={`This ${what} was not found.`} action={back}>
      It may have been removed, or the link is wrong.
    </StateFrame>
  )
}
