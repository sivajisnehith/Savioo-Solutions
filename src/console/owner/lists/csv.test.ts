import { describe, expect, it } from 'vitest'
import { asSheet, contactRows, guessColumns, NO_COLUMN, preview } from './columns'
import { MAX_FILE_BYTES, parseCsv, readCsv } from './csv'

const cells = (text: string) => parseCsv(text).map((r) => r.cells)
const sheetOf = (text: string) => asSheet(parseCsv(text))

describe('parseCsv', () => {
  it('reads quotes, commas and line breaks inside a cell', () => {
    expect(cells('Name,Phone\r\n"Rao, Asha","98765 43210"\r\n"Say ""hi""\nthere",1')).toEqual([
      ['Name', 'Phone'],
      ['Rao, Asha', '98765 43210'],
      ['Say "hi"\nthere', '1'],
    ])
  })

  it.each([';', '\t'])('finds the separator %j', (d) => {
    expect(cells(`Name${d}Phone\nAsha${d}98`)).toEqual([
      ['Name', 'Phone'],
      ['Asha', '98'],
    ])
  })

  it('skips empty lines but keeps the row numbers of the file', () => {
    expect(parseCsv('a,b\n\n,\nc,d\n')).toEqual([
      { number: 1, cells: ['a', 'b'] },
      { number: 4, cells: ['c', 'd'] },
    ])
  })
})

describe('readCsv', () => {
  it('reads Telugu names, and files Excel saved without UTF-8', async () => {
    const telugu = await readCsv(new File(['\uFEFFపేరు,Phone\nఆశ,1'], 'a.csv'))
    expect(telugu[0]?.cells[0]).toBe('పేరు')
    expect(telugu[1]?.cells[0]).toBe('ఆశ')
    const windows = await readCsv(new File([new Uint8Array([0x4a, 0x6f, 0x73, 0xe9])], 'b.csv'))
    expect(windows[0]?.cells[0]).toBe('José')
  })

  it.each([
    [new File(['x'], 'list.xlsx'), /save it as CSV/],
    [new File(['\n\n'], 'empty.csv'), /empty/],
    [new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'big.csv'), /larger than 5 MB/],
    [new File(['a\n'.repeat(10_002)], 'long.csv'), /at most 10,000/],
  ])('refuses what it cannot use', async (file, message) => {
    await expect(readCsv(file)).rejects.toThrow(message)
  })
})

describe('columns', () => {
  it('finds the numbers by what is in them and the names by the heading', () => {
    const sheet = sheetOf('City,Customer name,Contact no\nGuntur,Asha,98765 43210\nTenali,Ravi,x')
    expect(guessColumns(sheet)).toEqual({ phone: 2, name: 1 })
    expect(contactRows(sheet, { phone: 2, name: 1 })[0]).toEqual({
      row: 2,
      name: 'Asha',
      phone: '98765 43210',
    })
  })

  it('keeps the first row when it is already a customer', () => {
    const sheet = sheetOf('9876543210,Asha\n9123456780,Ravi')
    expect(sheet.headings).toEqual(['Column 1', 'Column 2'])
    expect(sheet.rows).toHaveLength(2)
    expect(guessColumns(sheet)).toEqual({ phone: 0, name: NO_COLUMN })
  })

  it('counts good, repeated and wrong numbers, and those Excel shortened', () => {
    const sheet = sheetOf('Phone\n9876543210\n+91 98765 43210\n9.19E+11\n12')
    expect(preview(contactRows(sheet, { phone: 0, name: NO_COLUMN }))).toEqual({
      good: 1,
      repeated: 1,
      invalid: 2,
      roundedByExcel: 1,
      wrongRows: [4, 5],
    })
  })
})
