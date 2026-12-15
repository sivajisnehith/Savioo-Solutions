import { buttonClasses, EmptyState, NotFound, PageHeader } from '../components/ui'
import { Link } from 'react-router'

/** A section that exists in the navigation but is built in a later phase. */
export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState title="Not available yet">{description}</EmptyState>
    </>
  )
}

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <NotFound
        what="This page"
        back={
          <Link to="/businesses" className={buttonClasses('secondary')}>
            Go to businesses
          </Link>
        }
      />
    </>
  )
}

/** Shown while an on-demand page loads on the first visit: nothing (it takes
 * milliseconds; a spinner would only flash). */
export function Blank() {
  return null
}
