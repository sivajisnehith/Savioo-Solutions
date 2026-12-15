import { useEffect, useRef, type ReactNode } from 'react'
import { APP_NAME, useDocumentTitle } from './document-title'

type PageHeaderProps = {
  title: string
  description?: ReactNode
  /** Primary action last (rightmost). */
  actions?: ReactNode
  /** The app in the browser tab title: the staff console unless the owner app says. */
  app?: string
}

/** Page title (the one H1), description and actions. On arrival focus moves to the H1, so
 * screen-reader and keyboard users start at the new page, not the old link. */
export function PageHeader({ title, description, actions, app = APP_NAME }: PageHeaderProps) {
  useDocumentTitle(title, app)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 ref={heading} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
          {title}
        </h1>
        {description && <p className="text-text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
