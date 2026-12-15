import { cx } from '../../lib/cx'

/** A grey placeholder shaped like the content. Hidden from assistive tech: the region
 * that is loading sets aria-busy instead. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx('h-4 animate-pulse rounded-sm bg-subtle motion-reduce:animate-none', className)}
    />
  )
}
