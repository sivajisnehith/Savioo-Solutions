import { Link } from 'react-router'
import { AuthLayout } from '../features/auth/AuthLayout'
import { OWNER_HELP, OWNER_LINK } from './owner-text'

export function OwnerNotFound() {
  return (
    <AuthLayout title="Page not found" owner footer={OWNER_HELP}>
      <p className="text-text-muted">The link may be wrong or out of date.</p>
      <Link to="/" className={OWNER_LINK}>
        Go to your account
      </Link>
    </AuthLayout>
  )
}
