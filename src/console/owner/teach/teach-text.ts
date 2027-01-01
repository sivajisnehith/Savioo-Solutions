// Words of the Teach page.
import type { Teaching } from '../../api/types'

// The server's headings are written for the agent; these are their names for the owner.
const SECTION_NAMES: readonly (readonly [start: string, name: string])[] = [
  ['ABOUT', 'About your business'],
  ['PRODUCTS', 'Products and prices'],
  ['OFFERS', 'Offers'],
  ['POLICIES', 'Rules and policies'],
  ['HOURS', 'Timings and contact'],
  ['FAQ', 'Questions and answers'],
  ['DO NOT', 'What the agent must not say'],
]

export function sectionName(heading: string): string {
  const upper = heading.toUpperCase()
  return SECTION_NAMES.find(([start]) => upper.startsWith(start))?.[1] ?? (heading || 'Other')
}

/** What the agent must not say: owners add to it, only staff take away. */
export function isRule(heading: string): boolean {
  return heading.toUpperCase().startsWith('DO NOT')
}

const SOURCE_NAMES: Record<Teaching['source'], string> = {
  text: 'Your text',
  photo: 'Your photo',
  voice: 'Your voice note',
  webpage: 'Web page',
}

export function teachingName({ source, label }: Pick<Teaching, 'source' | 'label'>): string {
  return label ? `${SOURCE_NAMES[source]}: ${label}` : SOURCE_NAMES[source]
}

/** A line of the brief as people read it: without its list mark. */
export function plainLine(line: string): string {
  return line.replace(/^-\s+/, '')
}
