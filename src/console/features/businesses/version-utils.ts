// Versions of an agent profile or a knowledge brief: draft, published, archived.
import type { BadgeTone } from '../../components/ui'
import type { VersionStatus } from '../../api/types'

export const VERSION_LABELS: Record<VersionStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}

export const VERSION_TONES: Record<VersionStatus, BadgeTone> = {
  draft: 'info',
  published: 'success',
  archived: 'neutral',
}

type Versioned = { id: string; status: VersionStatus }

/** The version to show: the one asked for, else the draft, else the published one. */
export function pickVersion<T extends Versioned>(
  items: readonly T[],
  requested: string | null,
): T | undefined {
  return (
    items.find((v) => v.id === requested) ??
    items.find((v) => v.status === 'draft') ??
    items.find((v) => v.status === 'published') ??
    items[0]
  )
}

export type Change = { field: string; before: string; after: string }

/** The fields that differ between the published version and the draft, for the
 * publish dialog. */
export function changesBetween<T extends object>(
  before: T | undefined,
  after: T,
  fields: ReadonlyArray<{ key: keyof T; label: string; show?: (value: T) => string }>,
): Change[] {
  return fields.flatMap(({ key, label, show }) => {
    const render = (v: T | undefined) => (v === undefined ? '' : show ? show(v) : String(v[key]))
    const [b, a] = [render(before), render(after)]
    return b === a ? [] : [{ field: label, before: b, after: a }]
  })
}
/** Reject an unavailable selection before constructing a version-specific request. */
export function requireVersion<T>(version: T | undefined): T {
  if (version === undefined) throw new Error('Select a saved version before continuing.')
  return version
}
