// Components every business form shares: the error that stays above the form, and a
// warning before unsaved changes are lost. Helpers are in form-utils.ts.
import { useEffect } from 'react'
import { useBeforeUnload, useBlocker } from 'react-router'
import { errorMessage, isApiError } from '../../api/errors'
import { Alert, Button, ConfirmDialog } from '../../components/ui'

/** The error of a save, above the form, until the next try. A stale write offers a
 * reload; the person's input stays on the page so they can copy it first. */
export function SaveError({ error, onReload }: { error: unknown; onReload: () => void }) {
  if (!error) return null
  if (isApiError(error, 'STALE_WRITE')) {
    return (
      <Alert
        tone="warning"
        title="Someone changed this while you were editing."
        action={<Button onClick={onReload}>Reload their changes</Button>}
      >
        Reloading replaces what you typed here; copy anything you want to keep first.
      </Alert>
    )
  }
  const reference = isApiError(error) ? error.requestId : null
  return (
    <Alert tone="danger" title="This was not saved.">
      {errorMessage(error)}
      {reference && <span className="mt-1 block text-sm">Reference: {reference}</span>}
    </Alert>
  )
}

/** Asks before leaving with unsaved changes: in-app links (a dialog) and closing or
 * reloading the tab (the browser's own prompt). */
export function UnsavedChangesGuard({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  )
  useBeforeUnload((event) => {
    if (dirty) event.preventDefault()
  })
  useEffect(() => {
    if (!dirty && blocker.state === 'blocked') blocker.reset()
  }, [dirty, blocker])
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => !open && blocker.reset?.()}
      title="Leave without saving?"
      description="Your changes on this page will be lost."
      confirmLabel="Leave without saving"
      onConfirm={() => blocker.proceed?.()}
    />
  )
}
