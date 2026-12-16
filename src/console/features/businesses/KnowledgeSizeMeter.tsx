import type { KnowledgeOptions } from '../../api/types.ts'
import { cx } from '../../lib/cx.ts'

export function SizeMeter({
  chars,
  options,
}: {
  readonly chars: number
  readonly options: KnowledgeOptions
}) {
  const over = chars > options.publish_max_chars
  const near = !over && chars >= options.warn_from_chars
  return (
    <span
      className={cx(
        'tabular-nums',
        over ? 'font-medium text-danger-fg' : near ? 'font-medium text-warning-fg' : undefined,
      )}
    >
      {chars.toLocaleString('en-IN')} / {options.publish_max_chars.toLocaleString('en-IN')}{' '}
      characters
      {over
        ? ': too long to publish. Shorten it; a draft can be saved.'
        : near
          ? ': close to the limit.'
          : ''}
    </span>
  )
}
