import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'
import { Input } from './Input'

describe('Field', () => {
  it('ties the label and hint to the input', () => {
    render(
      <Field label="Email" hint="Your work email">
        {(control) => <Input {...control} />}
      </Field>,
    )
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAccessibleDescription('Your work email')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('shows the error in place of the hint and marks the input invalid', () => {
    render(
      <Field label="Password" hint="At least 10 characters" error="Password is too short.">
        {(control) => <Input type="password" {...control} />}
      </Field>,
    )
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Password is too short.')
    expect(screen.queryByText('At least 10 characters')).not.toBeInTheDocument()
  })

  it('marks optional fields in words', () => {
    render(
      <Field label="Phone" optional>
        {(control) => <Input {...control} />}
      </Field>,
    )
    expect(screen.getByText('(optional)')).toBeInTheDocument()
  })
})
