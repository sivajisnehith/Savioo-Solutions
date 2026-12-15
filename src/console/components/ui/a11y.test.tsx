import { render } from '@testing-library/react'
import { describe, it } from 'vitest'
import { expectNoA11yViolations } from '../../test/a11y'
import { Alert } from './Alert'
import { Button, IconButton } from './Button'
import { CopyButton } from './CopyButton'
import { Field } from './Field'
import { Input } from './Input'
import { EmptyState, ErrorState } from './StateViews'
import { StatusBadge } from './StatusBadge'
import { Table, TBody, Td, Th, THead, Tr } from './Table'

describe('accessibility (axe)', () => {
  it('the components together have no violations', async () => {
    const { container } = render(
      <main>
        <h1>Components</h1>
        <Button variant="primary">Save</Button>
        <IconButton label="More actions" icon={<svg aria-hidden="true" />} />
        <CopyButton value="x" label="Copy reference" />
        <Field label="Email" hint="Work email" error="Enter a valid email address.">
          {(control) => <Input type="email" {...control} />}
        </Field>
        <Alert tone="warning" title="Calling is paused">
          A platform admin paused calling.
        </Alert>
        <StatusBadge tone="success">Active</StatusBadge>
        <Table caption="Audit log">
          <THead>
            <Tr>
              <Th>Action</Th>
            </Tr>
          </THead>
          <TBody>
            <Tr>
              <Td>Login</Td>
            </Tr>
          </TBody>
        </Table>
        <EmptyState title="No audit entries yet" />
        <ErrorState message="The server did not answer." requestId="req-12345678" />
      </main>,
    )
    await expectNoA11yViolations(container)
  })
})
