import type { ReactNode } from 'react'
import { useDocumentTitle } from '../../components/ui'

type AuthLayoutProps = {
  title: string
  description?: ReactNode
  children: ReactNode
  /** Replaces the default help line. */
  footer?: ReactNode
  /** The tab title's app name; the owner app passes OWNER_APP_NAME. */
  appName?: string
}

/** One narrow column, a little above centre (admin-console-ui patterns §1). */
export function AuthLayout({ title, description, children, footer, appName }: AuthLayoutProps) {
  useDocumentTitle(title, appName)
  return (
    <div className="min-h-dvh bg-canvas px-4 pt-16 pb-12 sm:pt-32">
      <main className="mx-auto flex w-full max-w-auth flex-col gap-6">
        <p className="text-md font-semibold text-text">Vaani</p>
        <div className="flex flex-col gap-6 sm:rounded-lg sm:border sm:border-border sm:bg-surface sm:p-8">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-xl font-semibold">{title}</h1>
            {description && <p className="text-text-muted">{description}</p>}
          </div>
          {children}
        </div>
        <p className="text-sm text-text-muted">
          {footer ?? 'Trouble logging in? Ask your platform admin.'}
        </p>
      </main>
    </div>
  )
}
