// The second half of an upload: the list's name, its columns, and what will be called.
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { errorMessage } from '../../api/errors'
import { Alert, Button, Field, Input, Select } from '../../components/ui'
import { count } from './campaign-text'
import { contactRows, guessColumns, NO_COLUMN, preview, type Preview, type Sheet } from './columns'
import { useCreateList } from './list-queries'

const NAME_MAX = 100

export function ListForm({ fileName, sheet }: { fileName: string; sheet: Sheet }) {
  const navigate = useNavigate()
  const [name, setName] = useState(fileName.slice(0, NAME_MAX))
  const [columns, setColumns] = useState(() => guessColumns(sheet))
  const rows = useMemo(() => contactRows(sheet, columns), [sheet, columns])
  const checked = useMemo(() => preview(rows), [rows])
  const create = useCreateList()
  // A repeat of the same request finds the saved list; anything else is a new request.
  const [intent, setIntent] = useState<{ what: string; key: string } | null>(null)
  const [tried, setTried] = useState(false)
  const nameError = tried && name.trim() === '' ? 'Give the list a name.' : undefined
  const phoneError =
    checked.good > 0
      ? undefined
      : columns.phone === NO_COLUMN
        ? 'Choose the column with the mobile numbers.'
        : 'No Indian mobile number was found in this column.'

  function submit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (name.trim() === '' || phoneError) return
    const what = JSON.stringify([name.trim(), columns])
    const key = intent?.what === what ? intent.key : crypto.randomUUID()
    setIntent({ what, key })
    create.mutate(
      { name: name.trim(), rows, key },
      { onSuccess: (list) => void navigate(`/lists/${list.id}`) },
    )
  }

  const options = sheet.headings.map((heading, i) => (
    <option key={i} value={i}>
      {heading}
    </option>
  ))
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <Field label="Name of the list" error={nameError}>
        {(control) => (
          <Input
            {...control}
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Field label="Column with mobile numbers" error={phoneError}>
          {(control) => (
            <Select
              {...control}
              value={columns.phone}
              onChange={(e) => setColumns({ ...columns, phone: Number(e.target.value) })}
            >
              <option value={NO_COLUMN}>Choose a column</option>
              {options}
            </Select>
          )}
        </Field>
        <Field label="Column with names" hint="Your agent greets customers by name.">
          {(control) => (
            <Select
              {...control}
              value={columns.name}
              onChange={(e) => setColumns({ ...columns, name: Number(e.target.value) })}
            >
              <option value={NO_COLUMN}>No names</option>
              {options}
            </Select>
          )}
        </Field>
      </div>
      {checked.good > 0 && <Checked checked={checked} />}
      {create.isError && (
        <Alert tone="danger" title="The list was not saved">
          <p>{errorMessage(create.error)}</p>
        </Alert>
      )}
      <Button type="submit" variant="primary" loading={create.isPending} className="self-start">
        {create.isPending
          ? 'Saving…'
          : checked.good > 0
            ? `Save ${count(checked.good, 'customer')}`
            : 'Save the list'}
      </Button>
    </form>
  )
}

function Checked({ checked }: { checked: Preview }) {
  const more = checked.invalid - checked.wrongRows.length
  return (
    <output className="flex flex-col gap-2">
      <p className="font-medium">{count(checked.good, 'customer')} can be called.</p>
      {checked.repeated > 0 && (
        <p className="text-sm text-text-muted">
          {count(checked.repeated, 'repeated number')} left out: everybody is called once.
        </p>
      )}
      {checked.invalid > 0 && (
        <Alert
          tone="warning"
          title={`${count(checked.invalid, 'row')} without an Indian mobile number`}
        >
          <p>
            Left out: row {checked.wrongRows.join(', ')}
            {more > 0 && ` and ${more.toLocaleString('en-IN')} more`}.
          </p>
          {checked.roundedByExcel > 0 && (
            <p>
              Excel shortened {count(checked.roundedByExcel, 'number')} to the form 9.19E+11. Set
              the column to Number without decimals in Excel, then save the CSV again.
            </p>
          )}
        </Alert>
      )}
    </output>
  )
}
