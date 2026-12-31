// Upload a list: choose the file, check which column is which, save.
import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { Alert, Field, OWNER_APP_NAME, PageHeader, Spinner } from '../../components/ui'
import { OWNER_LINK } from '../owner-text'
import { asSheet, type Sheet } from './columns'
import { CsvError, readCsv } from './csv'
import { ListForm } from './ListForm'

type Chosen = { readonly name: string; readonly sheet: Sheet; readonly key: string }

export function NewListPage() {
  const [chosen, setChosen] = useState<Chosen | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [reading, setReading] = useState(false)

  async function choose(file: File | undefined) {
    if (!file) return
    setChosen(null)
    setProblem(null)
    setReading(true)
    try {
      const sheet = asSheet(await readCsv(file))
      setChosen({ name: file.name.replace(/\.[^.]+$/, ''), sheet, key: crypto.randomUUID() })
    } catch (error) {
      setProblem(
        error instanceof CsvError
          ? error.message
          : 'This file could not be read. Choose it again, or save it as CSV once more.',
      )
    } finally {
      setReading(false)
    }
  }

  return (
    <>
      <Link to="/lists" className={OWNER_LINK}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        All lists
      </Link>
      <PageHeader
        title="Upload a list"
        description="Only names and mobile numbers are saved. The file stays on your device."
        app={OWNER_APP_NAME}
      />
      <div className="flex max-w-form flex-col gap-6">
        <Field
          label="CSV file"
          hint="From Excel or Google Sheets: save or download the sheet as CSV. Up to 10,000 rows."
        >
          {(control) => (
            <input
              {...control}
              type="file"
              accept=".csv,.txt,.tsv,text/csv"
              onChange={(event) => void choose(event.target.files?.[0])}
              className="w-full rounded-md border border-border bg-surface p-2 text-base file:mr-3 file:rounded-md file:border-0 file:bg-subtle file:px-3 file:py-1.5 file:font-medium file:text-text"
            />
          )}
        </Field>
        {reading && <Spinner />}
        {problem && <Alert tone="danger" title={problem} />}
        {chosen && <ListForm key={chosen.key} fileName={chosen.name} sheet={chosen.sheet} />}
      </div>
    </>
  )
}
