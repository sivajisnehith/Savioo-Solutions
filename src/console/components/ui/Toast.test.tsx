import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'
import { ToastProvider } from './Toast'
import { useToast } from './toast-context'

function SaveButton() {
  const toast = useToast()
  return <Button onClick={() => toast({ title: 'Business saved' })}>Save</Button>
}

describe('Toast', () => {
  it('confirms an action politely and can be dismissed', async () => {
    render(
      <ToastProvider>
        <SaveButton />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    const toast = await screen.findByText('Business saved')
    expect(toast).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Business saved')).not.toBeInTheDocument()
  })

  it('refuses to work without its provider', () => {
    expect(() => render(<SaveButton />)).toThrow('useToast() needs <ToastProvider>')
  })
})
