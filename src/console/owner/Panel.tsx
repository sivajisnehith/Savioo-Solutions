import { useId, type ReactNode } from 'react'

type PanelProps = {
  readonly title: string
  readonly note?: string
  /** A link or button that belongs to the whole panel. */
  readonly action?: ReactNode
  readonly children: ReactNode
}

/** One group of related content on a dashboard page, named by its heading. */
export function Panel({ title, note, action, children }: PanelProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={id} className="text-md font-semibold">
            {title}
          </h2>
          {note && <p className="text-sm text-text-muted">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
