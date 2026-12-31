// One list: what it would take and cost to call it, and the button that starts it.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { errorMessage, isApiError } from '../../api/errors'
import type { ContactListDetail } from '../../api/types'
import {
  Alert,
  Button,
  ConfirmDialog,
  ErrorState,
  NotFound,
  OWNER_APP_NAME,
  PageHeader,
  Skeleton,
} from '../../components/ui'
import { useDelayedFlag } from '../../lib/useDelayedFlag'
import { formatCallTime } from '../calls/call-format'
import { OWNER_LINK } from '../owner-text'
import { Panel } from '../Panel'
import { count } from './campaign-text'
import { useContactList, useDeleteList } from './list-queries'
import { StartCalling } from './StartCalling'

const REASON: Record<ContactListDetail['left_out'][number]['reason'], string> = {
  invalid_phone: 'not an Indian mobile number',
  repeated: 'number appears twice',
  opted_out: 'asked not to be called again',
}

const ROWS_SHOWN = 15

export function ListPage() {
  const { listId = '' } = useParams()
  const list = useContactList(listId)
  const slow = useDelayedFlag(list.isPending)
  return (
    <>
      <Link to="/lists" className={OWNER_LINK}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        All lists
      </Link>
      {list.isPending ? (
        slow && <Skeleton className="h-64 w-full" />
      ) : list.isError ? (
        isApiError(list.error, 'NOT_FOUND') ? (
          <NotFound what="list" />
        ) : (
          <ErrorState
            message={errorMessage(list.error)}
            onRetry={() => void list.refetch()}
            retrying={list.isFetching}
          />
        )
      ) : (
        <ListDetail list={list.data} />
      )}
    </>
  )
}

function ListDetail({ list }: { list: ContactListDetail }) {
  return (
    <>
      <PageHeader
        title={list.name}
        description={`${count(list.contact_count, 'customer')}, uploaded ${formatCallTime(list.created_at)}`}
        app={OWNER_APP_NAME}
        actions={<DeleteList list={list} />}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <StartCalling list={list} />
        {list.left_out.length > 0 && <LeftOut list={list} />}
      </div>
    </>
  )
}

function LeftOut({ list }: { list: ContactListDetail }) {
  const total = list.invalid_count + list.repeated_count + list.opted_out_count
  const shown = list.left_out.slice(0, ROWS_SHOWN)
  const more = total - shown.length
  return (
    <Panel title="Rows left out" note={`${count(total, 'row')} of your file will not be called.`}>
      <ul className="flex flex-col gap-1 text-sm">
        {shown.map(({ row, reason }) => (
          <li key={row}>
            Row {row}: {REASON[reason]}
          </li>
        ))}
        {more > 0 && <li className="text-text-muted">And {count(more, 'more row')}.</li>}
      </ul>
    </Panel>
  )
}

function DeleteList({ list }: { list: ContactListDetail }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const remove = useDeleteList(list.id)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Delete list</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          remove.reset()
        }}
        title={`Delete the list "${list.name}"?`}
        description={`The ${count(list.contact_count, 'name and number', 'names and numbers')} are deleted for good. Calls already made stay in your history.`}
        confirmLabel="Delete list"
        pending={remove.isPending}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => void navigate('/lists') })}
      >
        {remove.isError && <Alert tone="danger" title={errorMessage(remove.error)} />}
      </ConfirmDialog>
    </>
  )
}
