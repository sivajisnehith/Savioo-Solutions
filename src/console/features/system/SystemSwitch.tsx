// One platform switch: what it does now, facts about it, and a button that asks why
// before changing it (the reason goes to the audit log).
import { useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { errorMessage } from '../../api/errors'
import {
  Alert,
  Button,
  ConfirmDialog,
  Field,
  Input,
  StatusBadge,
  useToast,
} from '../../components/ui'
import { formatDateTime } from '../../lib/format'

const REASON_MIN = 3
const REASON_MAX = 200

type Tone = 'success' | 'danger' | 'neutral'

/** What pressing the button does, in words. */
export type SwitchChange = {
  button: string
  title: string
  description: string
  confirm: string
  tone: 'primary' | 'danger'
}

type Props = {
  title: string
  status: { label: string; tone: Tone }
  summary: string
  facts: ReadonlyArray<{ term: string; value: ReactNode }>
  updatedAt: string | null
  updatedBy: string | null
  change: SwitchChange
  /** Saves the change; resolves to the toast's words. */
  save: (reason: string) => Promise<string>
}

function changedBy(by: string | null): string {
  if (!by) return 'never changed'
  if (by === 'admin') return 'by the server admin tool'
  return 'by a staff member'
}

export function SystemSwitch(props: Props) {
  const { title, status, summary, facts, updatedAt, updatedBy, change } = props
  const [open, setOpen] = useState(false)
  const titleId = `switch-${title.toLowerCase().replaceAll(' ', '-')}`
  return (
    <section
      aria-labelledby={titleId}
      className="flex max-w-form flex-col gap-4 rounded-lg border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id={titleId} className="text-md font-semibold">
          {title}
        </h2>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <p className="text-text-muted">{summary}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {facts.map(({ term, value }) => (
          <div key={term} className="contents">
            <dt className="text-text-muted">{term}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
        <dt className="text-text-muted">Last change</dt>
        <dd>
          {updatedAt ? `${formatDateTime(updatedAt)}, ` : ''}
          {changedBy(updatedBy)}
        </dd>
      </dl>
      <Button
        variant={change.tone === 'danger' ? 'danger' : 'primary'}
        className="self-start"
        onClick={() => setOpen(true)}
      >
        {change.button}
      </Button>
      <ChangeDialog change={change} save={props.save} open={open} onOpenChange={setOpen} />
    </section>
  )
}

type DialogProps = Pick<Props, 'change' | 'save'> & {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function ChangeDialog({ change, save, open, onOpenChange }: DialogProps) {
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const saving = useMutation({
    mutationFn: save,
    onSuccess: (done) => {
      setOpen(false)
      setReason('')
      toast({ title: done })
    },
  })
  const setOpen = (next: boolean) => {
    if (!next) {
      saving.reset()
      setReasonError(null)
    }
    onOpenChange(next)
  }
  const confirm = () => {
    const why = reason.trim()
    const tooShort = why.length < REASON_MIN
    setReasonError(tooShort ? `Say why, in at least ${REASON_MIN} characters.` : null)
    if (!tooShort) saving.mutate(why)
  }
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title={change.title}
      description={change.description}
      confirmLabel={change.confirm}
      tone={change.tone}
      onConfirm={confirm}
      pending={saving.isPending}
    >
      <ReasonField value={reason} error={reasonError} onChange={setReason} onEnter={confirm} />
      {saving.isError && <Alert tone="danger" title={errorMessage(saving.error)} />}
    </ConfirmDialog>
  )
}

type ReasonProps = {
  value: string
  error: string | null
  onChange: (value: string) => void
  onEnter: () => void
}

function ReasonField({ value, error, onChange, onEnter }: ReasonProps) {
  return (
    <Field label="Reason" hint="Kept in the audit log." error={error ?? undefined}>
      {(control) => (
        <Input
          {...control}
          value={value}
          maxLength={REASON_MAX}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            onEnter()
          }}
        />
      )}
    </Field>
  )
}
