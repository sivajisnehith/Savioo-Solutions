import { useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { Skeleton } from './Skeleton'

type TableProps = {
  /** Names the table for screen readers; shown only if captionVisible. */
  caption: string
  captionVisible?: boolean
  /** While loading or refreshing: announced through aria-busy. */
  busy?: boolean
  children: ReactNode
}

/** A real <table>: header row, hairline row dividers, no zebra stripes. Scrolls sideways
 * inside its frame on narrow screens instead of widening the page. */
export function Table({ caption, captionVisible = false, busy = false, children }: TableProps) {
  const captionId = useId()
  return (
    // Focusable and named, so keyboard users can scroll it sideways (WCAG 2.1.1).
    // `relative`: visually hidden text in cells (absolutely positioned) must be clipped by
    // this frame, or it stretches the whole page on narrow screens.
    <section
      aria-labelledby={captionId}
      tabIndex={0}
      className="relative overflow-x-auto rounded-lg border border-border bg-surface"
    >
      <table aria-busy={busy || undefined} className="w-full border-collapse text-left text-base">
        <caption
          id={captionId}
          className={captionVisible ? 'px-3 py-2 text-left font-medium' : 'sr-only'}
        >
          {caption}
        </caption>
        {children}
      </table>
    </section>
  )
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-border">{children}</thead>
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-border">{children}</tbody>
}

export function Tr({ className, ...rest }: ComponentProps<'tr'>) {
  return (
    <tr className={cx('transition-colors duration-100 hover:bg-subtle', className)} {...rest} />
  )
}

type Align = 'left' | 'right'

export function Th({
  align = 'left',
  className,
  ...rest
}: ComponentProps<'th'> & { align?: Align }) {
  return (
    <th
      scope="col"
      className={cx(
        'h-9 px-3 text-xs font-medium whitespace-nowrap text-text-faint',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}
      {...rest}
    />
  )
}

/** `numeric` right-aligns with tabular figures, for counts, money and durations. */
export function Td({
  numeric = false,
  className,
  ...rest
}: ComponentProps<'td'> & { numeric?: boolean }) {
  return (
    <td
      className={cx('h-10 px-3 align-middle', numeric && 'text-right tabular-nums', className)}
      {...rest}
    />
  )
}

const range = (n: number) => [...Array(n).keys()]

/** Placeholder rows with the table's own columns, for the first load. */
export function TableSkeletonRows({ columns, rows = 8 }: { columns: number; rows?: number }) {
  return (
    <>
      {range(rows).map((r) => (
        <tr key={r}>
          {range(columns).map((c) => (
            <td key={c} className="h-10 px-3">
              <Skeleton className={c === 0 ? 'w-32' : 'w-20'} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
