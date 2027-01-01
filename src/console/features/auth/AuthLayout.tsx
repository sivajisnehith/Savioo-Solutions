import type { ReactNode } from 'react'
import { useDocumentTitle } from '../../components/ui'
import { AuthWave } from './AuthWave'

type AuthLayoutProps = {
  title: string
  description?: ReactNode
  children: ReactNode
  /** Replaces the default help line. */
  footer?: ReactNode
  /** The business owners' app at /app; otherwise the staff console. */
  owner?: boolean
}

/** Every page before login: one card in the centre, on the website's colours. */
export function AuthLayout({ title, description, children, footer, owner }: AuthLayoutProps) {
  useDocumentTitle(title, owner ? 'Savioo' : 'Savioo admin')
  return (
    <div className="auth">
      <AuthWave />
      <main>
        <img src="/savioo/logo-white.png" alt="Savioo Solutions" width="132" height="51" />
        <div className="auth-form">
          <div>
            <h1>{title}</h1>
            {description && <p className="text-text-muted">{description}</p>}
          </div>
          {children}
          <p className="auth-help">{footer ?? 'Trouble logging in? Ask your platform admin.'}</p>
        </div>
      </main>
    </div>
  )
}
