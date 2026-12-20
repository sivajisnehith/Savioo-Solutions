import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Table, TableSkeletonRows, TBody, Td, Th, THead, Tr } from './Table'

describe('Table', () => {
  it('is a named table with column headers', () => {
    render(
      <Table caption="Audit log">
        <THead>
          <Tr>
            <Th>Action</Th>
            <Th align="right">Count</Th>
          </Tr>
        </THead>
        <TBody>
          <Tr>
            <Td>Login</Td>
            <Td numeric>12</Td>
          </Tr>
        </TBody>
      </Table>,
    )
    const table = screen.getByRole('table', { name: 'Audit log' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Action', 'Count'])
    expect(within(table).getByRole('cell', { name: '12' })).toHaveClass(
      'text-right',
      'tabular-nums',
    )
  })

  it('loading rows match the columns and mark the table busy', () => {
    render(
      <Table caption="Audit log" busy>
        <TBody>
          <TableSkeletonRows columns={4} rows={3} />
        </TBody>
      </Table>,
    )
    const table = screen.getByRole('table')
    expect(table).toHaveAttribute('aria-busy', 'true')
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    expect(within(table).getAllByRole('cell')).toHaveLength(12)
  })
})
