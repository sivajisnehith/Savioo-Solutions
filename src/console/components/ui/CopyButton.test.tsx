import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CopyButton } from './CopyButton'

describe('CopyButton', () => {
  it('copies the value and says so', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    render(<CopyButton value="abcde-fghjk" label="Copy recovery code" />)
    await user.click(screen.getByRole('button', { name: 'Copy recovery code' }))
    expect(writeText).toHaveBeenCalledWith('abcde-fghjk')
    expect(await screen.findByText('Copied')).toBeInTheDocument()
  })

  it('tells the person when copying is blocked', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    render(<CopyButton value="x" label="Copy key" />)
    await user.click(screen.getByRole('button', { name: 'Copy key' }))
    expect(await screen.findByText('Could not copy. Select the text instead.')).toBeInTheDocument()
  })
})
