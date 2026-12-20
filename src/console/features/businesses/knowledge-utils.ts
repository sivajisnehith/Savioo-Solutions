// The knowledge brief: its parts under the fixed headings, for the publish comparison.
import type { Change } from './version-utils'

/** The text under each heading (and any text before the first one). */
export function sections(text: string, headings: readonly string[]): Map<string, string> {
  const out = new Map<string, string>()
  let current = 'Before the first heading'
  let lines: string[] = []
  const flush = () => {
    const body = lines.join('\n').trim()
    if (body || out.has(current)) out.set(current, body)
    lines = []
  }
  for (const line of text.split('\n')) {
    if (headings.includes(line.trim())) {
      flush()
      current = line.trim()
      out.set(current, '')
    } else lines.push(line)
  }
  flush()
  return out
}

/** The headings whose text differs between the published brief and the draft. */
export function briefChanges(before: string, after: string, headings: readonly string[]): Change[] {
  const [a, b] = [sections(before, headings), sections(after, headings)]
  const names = [...new Set([...a.keys(), ...b.keys()])]
  return names.flatMap((name) => {
    const [x, y] = [a.get(name) ?? '', b.get(name) ?? '']
    return x === y ? [] : [{ field: name, before: x, after: y }]
  })
}
