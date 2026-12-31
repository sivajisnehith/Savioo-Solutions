// Which column holds the numbers and which the names, and which rows can be called.
import { normalizeIndiaMobile } from '../calls/call-format'
import type { CsvRow } from './csv'

export const NO_COLUMN = -1
const ROWS_LOOKED_AT = 200
const CELL_MAX = 200
const NAME_HEADING = /name|customer|contact|పేరు|नाम/i
const EXCEL_ROUNDED = /^\d(\.\d+)?e\+?\d+$/i

export type Sheet = {
  /** What to call each column: its heading, or "Column 2". */
  readonly headings: readonly string[]
  readonly rows: readonly CsvRow[]
}

export type Columns = { readonly phone: number; readonly name: number }

export type ContactRow = { row: number; name: string | null; phone: string }

export type Preview = {
  readonly good: number
  readonly invalid: number
  readonly repeated: number
  /** Numbers Excel shortened to 9.19E+11: the missing digits cannot be brought back. */
  readonly roundedByExcel: number
  /** The first rows with a wrong number, to find them in the file. */
  readonly wrongRows: readonly number[]
}

const isMobile = (cell: string | undefined) =>
  cell !== undefined && normalizeIndiaMobile(cell) !== null

/** The first row holds the headings unless it already has a phone number in it. */
export function asSheet(rows: readonly CsvRow[]): Sheet {
  const first = rows[0]
  const width = Math.max(0, ...rows.slice(0, ROWS_LOOKED_AT).map((r) => r.cells.length))
  const hasHeadings = first !== undefined && !first.cells.some(isMobile)
  return {
    headings: Array.from(
      { length: width },
      (_, i) => (hasHeadings && first.cells[i]) || `Column ${i + 1}`,
    ),
    rows: hasHeadings ? rows.slice(1) : rows,
  }
}

export function guessColumns({ headings, rows }: Sheet): Columns {
  const sample = rows.slice(0, ROWS_LOOKED_AT)
  const mobiles = headings.map((_, i) => sample.filter((r) => isMobile(r.cells[i])).length)
  const most = Math.max(0, ...mobiles)
  const phone = most > 0 ? mobiles.indexOf(most) : NO_COLUMN
  const name = headings.findIndex((h, i) => i !== phone && NAME_HEADING.test(h))
  return { phone, name }
}

/** What is sent. The server checks every row again and decides. */
export function contactRows({ rows }: Sheet, { phone, name }: Columns): ContactRow[] {
  return rows.map((r) => ({
    row: r.number,
    name: (name === NO_COLUMN ? '' : (r.cells[name] ?? '')).slice(0, CELL_MAX) || null,
    phone: (r.cells[phone] ?? '').slice(0, CELL_MAX),
  }))
}

const WRONG_ROWS_SHOWN = 10

export function preview(rows: readonly ContactRow[]): Preview {
  const seen = new Set<string>()
  const wrong: ContactRow[] = []
  let repeated = 0
  for (const row of rows) {
    const phone = normalizeIndiaMobile(row.phone)
    if (phone === null) wrong.push(row)
    else if (seen.has(phone)) repeated += 1
    else seen.add(phone)
  }
  return {
    good: seen.size,
    invalid: wrong.length,
    repeated,
    roundedByExcel: wrong.filter((r) => EXCEL_ROUNDED.test(r.phone)).length,
    wrongRows: wrong.slice(0, WRONG_ROWS_SHOWN).map((r) => r.row),
  }
}
