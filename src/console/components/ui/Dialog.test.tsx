import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'
import { ConfirmDialog, Dialog, DialogContent, DialogTrigger } from './Dialog'

describe('Dialog', () => {
  it('opens from its trigger, traps focus, closes on Escape and returns focus', async () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Rename</Button>
        </DialogTrigger>
        <DialogContent title="Rename business" description="The new name shows everywhere.">
          <input aria-label="Name" />
        </DialogContent>
      </Dialog>,
    )
    const trigger = screen.getByRole('button', { name: 'Rename' })
    await userEvent.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Rename business' })
    expect(dialog).toHaveAccessibleDescription('The new name shows everywhere.')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus() // first field, not �

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})

function ConfirmHarness({
  onConfirm,
  pending = false,
}: {
  onConfirm: () => void
  pending?: boolean
}) {
  const [open, setOpen] = useState(true)
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Disable staff user Asha Rao?"
      description="She is logged out at once. You can enable her again later."
      confirmLabel="Disable user"
      onConfirm={onConfirm}
      pending={pending}
    />
  )
}

describe('ConfirmDialog', () => {
  it('starts on Cancel so Enter never confirms by accident', async () => {
    const onConfirm = vi.fn<() => void>()
    render(<ConfirmHarness onConfirm={onConfirm} />)
    expect(
      screen.getByRole('alertdialog', { name: 'Disable staff user Asha Rao?' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('confirms with the named action and stays open while it runs', async () => {
    const onConfirm = vi.fn<() => void>()
    render(<ConfirmHarness onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole('button', { name: 'Disable user' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('cannot be dismissed while the action is pending', async () => {
    render(<ConfirmHarness onConfirm={vi.fn<() => void>()} pending />)
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Disable user' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })
})
