import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../../lib/cx'
import { INPUT_CLASSES } from './Input'

/** Native select (keyboard, screen readers and mobile pickers for free), styled. */
export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <div className={cx('relative', className)}>
      <select className={cx(INPUT_CLASSES, 'h-8 appearance-none pr-9 text-base')} {...rest}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-muted"
      />
    </div>
  )
}
