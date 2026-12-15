// The audit table, shared by the audit log page and a business's Audit tab.
import type { ReactNode } from 'react'
import type { AuditEntry } from '../../api/types'
import { CopyButton, Table, TableSkeletonRows, TBody, Td, Th, THead, Tr } from '../../components/ui'
import { formatDateTime } from '../../lib/format'
import { actionLabel, actorTypeLabel } from './labels'

const COLUMNS = 6

function shortId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 8)}…` : id
}

function EntryRow({ entry }: { entry: AuditEntry }) {
  const actor = entry.actor.display_name ?? actorTypeLabel(entry.actor.type)
  return (
    <Tr>
      <Td className="whitespace-nowrap">
        <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
      </Td>
      <Td className="whitespace-nowrap">
        <div className="flex flex-col">
          <span>{actor}</span>
          {entry.actor.display_name && (
            <span className="text-sm text-text-muted">{actorTypeLabel(entry.actor.type)}</span>
          )}
        </div>
      </Td>
      <Td className="whitespace-nowrap">{actionLabel(entry.action)}</Td>
      <Td className="whitespace-nowrap">
        <span className="text-text-muted">{entry.entity.type}</span>{' '}
        <code className="font-mono text-sm" title={entry.entity.id}>
          {shortId(entry.entity.id)}
        </code>
      </Td>
      <Td className="whitespace-nowrap">
        {entry.ip ? <code className="font-mono text-sm">{entry.ip}</code> : '—'}
      </Td>
      <Td>
        {entry.request_id ? (
          <span className="inline-flex items-center gap-1">
            <code className="font-mono text-sm" title={entry.request_id}>
              {shortId(entry.request_id)}
            </code>
            <CopyButton value={entry.request_id} label={`Copy reference ${entry.request_id}`} />
          </span>
        ) : (
          '—'
        )}
      </Td>
    </Tr>
  )
}

/** Entries newest first; skeleton rows while the first page loads slowly. */
export function AuditTable({
  caption,
  entries,
  busy,
  loading,
}: {
  caption: string
  entries: readonly AuditEntry[]
  busy: boolean
  /** First load, after the delay: show skeleton rows. */
  loading: boolean
}) {
  let body: ReactNode = entries.map((entry) => <EntryRow key={entry.id} entry={entry} />)
  if (loading) body = <TableSkeletonRows columns={COLUMNS} rows={8} />
  return (
    <Table caption={caption} busy={busy}>
      <THead>
        <Tr>
          <Th>Time</Th>
          <Th>Who</Th>
          <Th>Action</Th>
          <Th>Target</Th>
          <Th>IP address</Th>
          <Th>Reference</Th>
        </Tr>
      </THead>
      <TBody>{body}</TBody>
    </Table>
  )
}
