// Development-only page showing every UI component and state, for visual review and the
// screenshot audit. Open http://localhost:5173/admin/__ui (never part of the build).
import { useState } from 'react'
import { MoreHorizontal, Plus } from 'lucide-react'
import {
  Alert,
  Button,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogContent,
  DialogTrigger,
  EmptyState,
  ErrorState,
  Field,
  Forbidden,
  IconButton,
  Input,
  NoResults,
  StatusBadge,
  Table,
  TableSkeletonRows,
  TBody,
  Td,
  Th,
  THead,
  ToastProvider,
  Tr,
  useToast,
} from '../components/ui'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-md font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function ToastDemo() {
  const toast = useToast()
  return (
    <Button onClick={() => toast({ title: 'Business saved', description: 'Pronto' })}>
      Show toast
    </Button>
  )
}

function Preview() {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const dark = document.documentElement.getAttribute('data-theme') === 'dark'
  return (
    <main className="flex max-w-dialog flex-col gap-8 p-8 lg:max-w-none">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">UI components</h1>
        <Button
          size="sm"
          onClick={() =>
            document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark')
          }
        >
          Switch theme
        </Button>
      </header>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" icon={<Plus aria-hidden="true" className="size-4" />}>
            Create business
          </Button>
          <Button>Cancel</Button>
          <Button variant="ghost">Clear filters</Button>
          <Button variant="danger">Disable user</Button>
          <Button variant="primary" loading>
            Log in
          </Button>
          <Button disabled>Disabled</Button>
          <IconButton
            label="More actions"
            icon={<MoreHorizontal aria-hidden="true" className="size-4" />}
          />
          <Button size="sm">Small</Button>
          <Button size="lg" variant="primary">
            Large
          </Button>
        </div>
      </Section>

      <Section title="Fields">
        <div className="grid max-w-form gap-5">
          <Field label="Email" hint="The address you log in with.">
            {(c) => <Input type="email" autoComplete="off" {...c} />}
          </Field>
          <Field label="Password" error="Password must be at least 10 characters.">
            {(c) => <Input type="password" defaultValue="short" {...c} />}
          </Field>
          <Field label="Phone" optional>
            {(c) => <Input inputSize="lg" placeholder="+91 98765 43210" {...c} />}
          </Field>
          <Field label="Disabled">
            {(c) => <Input disabled defaultValue="Read only" {...c} />}
          </Field>
        </div>
      </Section>

      <Section title="Alerts and badges">
        <div className="grid max-w-form gap-3">
          <Alert
            tone="danger"
            title="Email or password is wrong, or the account is locked for a few minutes."
          />
          <Alert tone="warning" title="Calling is paused">
            A platform admin paused all calls at 14:05.
          </Alert>
          <Alert tone="success" title="Your account is ready. Log in." />
          <Alert tone="info" title="Your session ended. Log in again to continue." />
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="neutral">Draft</StatusBadge>
          <StatusBadge tone="info">Ringing</StatusBadge>
          <StatusBadge tone="success">Completed</StatusBadge>
          <StatusBadge tone="warning">Retrying</StatusBadge>
          <StatusBadge tone="danger">Failed</StatusBadge>
        </div>
      </Section>

      <Section title="Table">
        <Table caption="Example audit entries">
          <THead>
            <Tr>
              <Th>Time</Th>
              <Th>Actor</Th>
              <Th>Action</Th>
              <Th align="right">Entries</Th>
            </Tr>
          </THead>
          <TBody>
            <Tr>
              <Td>9 Dec 2026, 14:05</Td>
              <Td>Example staff user</Td>
              <Td>Logged in</Td>
              <Td numeric>1</Td>
            </Tr>
            <Tr>
              <Td>9 Dec 2026, 13:58</Td>
              <Td>System</Td>
              <Td>Account locked</Td>
              <Td numeric>12</Td>
            </Tr>
          </TBody>
        </Table>
        <Table caption="Loading" busy>
          <TBody>
            <TableSkeletonRows columns={4} rows={3} />
          </TBody>
        </Table>
      </Section>

      <Section title="States">
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-md border border-border">
            <EmptyState title="No audit entries yet">
              Logins and account changes appear here.
            </EmptyState>
          </div>
          <div className="rounded-md border border-border">
            <NoResults what="entries" onClear={() => {}} />
          </div>
          <div className="rounded-md border border-border">
            <ErrorState
              message="The server did not answer."
              requestId="0f3a9c1e2b7d4e5f"
              onRetry={() => {}}
            />
          </div>
          <div className="rounded-md border border-border">
            <Forbidden what="billing" />
          </div>
        </div>
      </Section>

      <Section title="Overlays">
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button>Open dialog</Button>
            </DialogTrigger>
            <DialogContent
              title="Rename business"
              description="The new name shows on every screen."
              footer={
                <>
                  <Button>Cancel</Button>
                  <Button variant="primary">Save name</Button>
                </>
              }
            >
              <Field label="Name">{(c) => <Input defaultValue="Pronto" {...c} />}</Field>
            </DialogContent>
          </Dialog>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Open confirmation
          </Button>
          <ToastDemo />
          <span className="inline-flex items-center gap-1">
            <code className="font-mono">abcde-fghjk</code>
            <CopyButton value="abcde-fghjk" label="Copy recovery code" />
          </span>
        </div>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Disable staff user Asha Rao?"
          description="She is logged out at once. You can enable her again later."
          confirmLabel="Disable user"
          onConfirm={() => setConfirmOpen(false)}
        />
      </Section>
    </main>
  )
}

export default function UiPreview() {
  return (
    <ToastProvider>
      <Preview />
    </ToastProvider>
  )
}
