// Reads a CSV file in the browser: the file itself never leaves the owner's device.

export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const MAX_ROWS = 10_000

export class CsvError extends Error {
  override readonly name = 'CsvError'
}

/** One line of the file with something in it, and its row number there (1: the first). */
export type CsvRow = { readonly number: number; readonly cells: readonly string[] }

const DELIMITERS = [',', ';', '\t'] as const

export async function readCsv(file: File): Promise<CsvRow[]> {
  if (/\.(xlsx?|xlsm|ods|numbers)$/i.test(file.name)) {
    throw new CsvError(
      'This is a spreadsheet file. Open it and save it as CSV, then choose the CSV file.',
    )
  }
  if (file.size > MAX_FILE_BYTES) throw new CsvError('This file is larger than 5 MB.')
  const rows = parseCsv(decode(await file.arrayBuffer()))
  if (rows.length === 0) throw new CsvError('This file is empty.')
  // One more: the first row may hold the column names.
  if (rows.length > MAX_ROWS + 1) {
    throw new CsvError(
      `This file has ${rows.length.toLocaleString('en-IN')} rows. Use at most 10,000 in one list.`,
    )
  }
  return rows
}

/** UTF-8, else what Excel on Windows writes when UTF-8 is not chosen. */
function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function parseCsv(text: string): CsvRow[] {
  const delimiter = delimiterOf(text)
  const rows: CsvRow[] = []
  let number = 0
  let cells: string[] = []
  let cell = ''
  let quoted = false

  const endRow = () => {
    cells.push(cell.trim())
    number += 1
    if (cells.some((c) => c !== '')) rows.push({ number, cells })
    cells = []
    cell = ''
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!
    if (quoted) {
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') {
        cell += '"'
        i += 1
      } else quoted = false
    } else if (char === '"' && cell.trim() === '') {
      cell = ''
      quoted = true
    } else if (char === delimiter) {
      cells.push(cell.trim())
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      endRow()
    } else cell += char
  }
  if (cell !== '' || cells.length > 0) endRow()
  return rows
}

/** Whichever separates the first line into the most columns. */
function delimiterOf(text: string): string {
  const firstLine = text.split(/\r|\n/, 1)[0] ?? ''
  const columns = (d: string) => firstLine.split(d).length
  return DELIMITERS.reduce((best, d) => (columns(d) > columns(best) ? d : best))
}
