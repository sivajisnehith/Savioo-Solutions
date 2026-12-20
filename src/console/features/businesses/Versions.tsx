// The version list and the publish dialog, shared by the agent and knowledge parts.
import { Link, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import type { VersionStatus } from '../../api/types'
import {
  Alert,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  StatusBadge,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '../../components/ui'
import { errorMessage } from '../../api/errors'
import { formatDateTime } from '../../lib/format'
import { VERSION_LABELS, VERSION_TONES, type Change } from './version-utils'

type VersionRow = {
  id: string
  version_no: number
  status: VersionStatus
  updated_at: string
  published_at: string | null
}

export function VersionList({
  caption,
  versions,
  selectedId,
}: {
  caption: string
  versions: readonly VersionRow[]
  selectedId: string | undefined
}) {
  const { pathname } = useLocation()
  return (
    <Table caption={caption}>
      <THead>
        <Tr>
          <Th>Version</Th>
          <Th>Status</Th>
          <Th>Changed</Th>
        </Tr>
      </THead>
      <TBody>
        {versions.map((v) => (
          <Tr key={v.id} className={v.id === selectedId ? 'bg-selected' : undefined}>
            <Td>
              <Link
                to={`${pathname}?version=${v.id}`}
                aria-current={v.id === selectedId ? 'true' : undefined}
                className="inline-flex min-h-7 items-center font-medium text-link hover:underline"
              >
                Version {v.version_no}
              </Link>
            </Td>
            <Td>
              <StatusBadge tone={VERSION_TONES[v.status]}>{VERSION_LABELS[v.status]}</StatusBadge>
            </Td>
            <Td className="whitespace-nowrap">
              <time dateTime={v.published_at ?? v.updated_at}>
                {formatDateTime(v.published_at ?? v.updated_at)}
              </time>
            </Td>
          </Tr>
        ))}
      </TBody>
    </Table>
  )
}

/** Publishing replaces what calls use from now on, so it shows exactly what changes. */
export function PublishDialog({
  open,
  onOpenChange,
  title,
  changes,
  firstVersion,
  onPublish,
  pending,
  error,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  changes: Change[]
  firstVersion: boolean
  onPublish: () => void
  pending: boolean
  error: unknown
  children?: ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent
        size="lg"
        title={title}
        description={
          firstVersion
            ? 'This becomes the first published version. Calls use it from now on.'
            : 'Calls use this version from now on; the published one is archived and kept.'
        }
        footer={
          <>
            <DialogClose asChild>
              <Button disabled={pending}>Cancel</Button>
            </DialogClose>
            <Button variant="primary" loading={pending} onClick={onPublish}>
              Publish
            </Button>
          </>
        }
      >
        {error ? (
          <Alert tone="danger" title="Not published.">
            {errorMessage(error)}
          </Alert>
        ) : null}
        {children}
        {!firstVersion &&
          (changes.length === 0 ? (
            <p className="text-text-muted">No differences from the published version.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <Table caption="What changes">
                <THead>
                  <Tr>
                    <Th>Field</Th>
                    <Th>Published now</Th>
                    <Th>After publishing</Th>
                  </Tr>
                </THead>
                <TBody>
                  {changes.map((c) => (
                    <Tr key={c.field}>
                      <Td className="align-top font-medium whitespace-nowrap">{c.field}</Td>
                      <Td className="align-top break-words whitespace-pre-wrap text-text-muted">
                        {c.before || '—'}
                      </Td>
                      <Td className="align-top break-words whitespace-pre-wrap">
                        {c.after || '—'}
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </div>
          ))}
      </DialogContent>
    </Dialog>
  )
}
