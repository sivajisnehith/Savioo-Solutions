import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Alert } from './Alert'
import { ErrorState, Forbidden, NoResults } from './StateViews'
import { StatusBadge } from './StatusBadge'

describe('state views', () => {
  it('error state explains, offers a retry and shows the reference for support', async () => {
    const onRetry = vi.fn<() => void>()
    render(
      <ErrorState
        message="The server did not answer."
        requestId="req-12345678"
        onRetry={onRetry}
      />,
    )
    const region = screen.getByRole('alert')
    expect(region).toHaveTextContent('This could not be loaded')
    expect(region).toHaveTextContent('Reference: req-12345678')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('no results offers to clear the filters', async () => {
    const onClear = vi.fn<() => void>()
    render(<NoResults what="calls" onClear={onClear} />)
    expect(screen.getByText('No calls match these filters.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('no access says who to ask, without a retry', () => {
    render(<Forbidden what="billing" />)
    expect(screen.getByText("You don't have access to billing.")).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('danger alerts interrupt; other alerts are polite', () => {
    render(
      <>
        <Alert tone="danger" title="Login failed" />
        <Alert tone="info" title="Session ended" />
      </>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Login failed')
    expect(screen.getByRole('status')).toHaveTextContent('Session ended')
  })

  it('status badges carry their meaning in text', () => {
    render(<StatusBadge tone="danger">Failed</StatusBadge>)
    expect(screen.getByText('Failed')).toBeVisible()
  })
})
