import type { ReactNode } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import * as RadixAlert from '@radix-ui/react-alert-dialog'
import { X } from 'lucide-react'
import { cx } from '../../lib/cx'
import { Button, IconButton } from './Button'

const OVERLAY = 'fixed inset-0 z-60 grid place-items-center overflow-y-auto bg-overlay p-4'
const PANEL =
  'flex w-full flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-lg focus:outline-none'

const DIALOG_WIDTHS = { sm: 'max-w-dialog-sm', md: 'max-w-dialog', lg: 'max-w-dialog-lg' }

export const Dialog = RadixDialog.Root
export const DialogTrigger = RadixDialog.Trigger
export const DialogClose = RadixDialog.Close

type DialogContentProps = {
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Buttons, primary last (rightmost). */
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
}

/** A short task (≤ 5 fields). Focus is trapped inside, Esc closes, and focus returns to
 * what opened it (Radix). Anything longer or linkable belongs on a page. */
export function DialogContent({
  title,
  description,
  children,
  footer,
  size = 'md',
}: DialogContentProps) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className={OVERLAY}>
        <RadixDialog.Content
          className={cx(PANEL, 'relative', DIALOG_WIDTHS[size])}
          // Without a description Radix needs an explicit "none", or it warns.
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <RadixDialog.Title className="pr-10 text-lg font-semibold">{title}</RadixDialog.Title>
          {description && (
            <RadixDialog.Description className="text-text-muted">
              {description}
            </RadixDialog.Description>
          )}
          {children}
          {footer && <div className="flex justify-end gap-2">{footer}</div>}
          {/* Last in the DOM, shown top right: focus starts on the first field, not on ×. */}
          <div className="absolute top-5 right-5">
            <RadixDialog.Close asChild>
              <IconButton
                size="sm"
                label="Close"
                icon={<X aria-hidden="true" className="size-4" />}
              />
            </RadixDialog.Close>
          </div>
        </RadixDialog.Content>
      </RadixDialog.Overlay>
    </RadixDialog.Portal>
  )
}

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** A question naming the object: "Disable staff user Asha Rao?" */
  title: string
  /** The consequence, and whether it can be undone. */
  description: ReactNode
  /** A verb: "Disable user". */
  confirmLabel: string
  tone?: 'primary' | 'danger'
  onConfirm: () => void
  pending?: boolean
  children?: ReactNode
}

/** Confirms an action that cannot be undone. Focus starts on Cancel, so Enter never
 * confirms by accident; the dialog stays open while the action runs. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  pending = false,
  children,
}: ConfirmDialogProps) {
  return (
    <RadixAlert.Root open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <RadixAlert.Portal>
        <RadixAlert.Overlay className={OVERLAY}>
          <RadixAlert.Content className={cx(PANEL, 'max-w-dialog-sm')}>
            <RadixAlert.Title className="text-lg font-semibold">{title}</RadixAlert.Title>
            <RadixAlert.Description className="text-text-muted">
              {description}
            </RadixAlert.Description>
            {children}
            <div className="flex justify-end gap-2">
              <RadixAlert.Cancel asChild>
                <Button disabled={pending}>Cancel</Button>
              </RadixAlert.Cancel>
              <Button
                variant={tone}
                loading={pending}
                onClick={(event) => {
                  event.preventDefault() // stay open until the caller closes it
                  onConfirm()
                }}
              >
                {confirmLabel}
              </Button>
            </div>
          </RadixAlert.Content>
        </RadixAlert.Overlay>
      </RadixAlert.Portal>
    </RadixAlert.Root>
  )
}
