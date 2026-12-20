import { Link } from 'react-router'
import { Alert, OWNER_APP_NAME } from '../components/ui/index.ts'
import { AuthLayout } from '../features/auth/AuthLayout.tsx'
import { OWNER_HELP, OWNER_LINK } from './owner-text.ts'

export function DeadLink() {
  return (
    <AuthLayout title="This link does not work" appName={OWNER_APP_NAME} footer={OWNER_HELP}>
      <Alert
        tone="danger"
        title="This link was already used, has expired, or a newer link replaced it."
      />
      <p className="text-text-muted">
        Ask for a new link by email, or ask your Savioo contact to send you one.
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Link to="/forgot" className={OWNER_LINK}>
          Get a new link
        </Link>
        <Link to="/login" className={OWNER_LINK}>
          Back to log in
        </Link>
      </div>
    </AuthLayout>
  )
}
