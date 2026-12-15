// The owner app's frame (Phase 3 F-2). Owners mostly use a phone: on small screens the
// four sections sit in a bar at the bottom, within reach of a thumb; from 640px up they
// are tabs under the header. One <nav> serves both, so assistive tech meets it once.
import { NavLink, Outlet } from 'react-router'
import { CircleUser, Clock, Phone, Wallet, type LucideIcon } from 'lucide-react'
import type { Me } from '../api/types'
import { CurrentUserContext } from '../features/session/current-user'
import { cx } from '../lib/cx'
import { activeBusiness } from './owner-session'

type Section = { to: string; label: string; icon: LucideIcon; end?: boolean }

const OWNER_SECTIONS: readonly Section[] = [
  { to: '/', label: 'Call', icon: Phone, end: true },
  { to: '/history', label: 'History', icon: Clock },
  { to: '/usage', label: 'Usage', icon: Wallet },
  { to: '/account', label: 'Account', icon: CircleUser },
]

function SectionNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface sm:static sm:z-auto sm:border-t-0 sm:border-b sm:bg-canvas"
    >
      <ul className="mx-auto flex max-w-2xl sm:gap-1 sm:px-4">
        {OWNER_SECTIONS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1 sm:flex-none">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-100',
                  'sm:min-h-10 sm:flex-row sm:gap-2 sm:border-b-2 sm:px-3 sm:text-sm',
                  isActive
                    ? 'text-link sm:border-accent'
                    : 'text-text-muted hover:text-text sm:border-transparent',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5 sm:size-4" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function OwnerShell({ me }: { me: Me }) {
  const business = activeBusiness(me)
  return (
    <CurrentUserContext value={me}>
      <a
        href="#main"
        className="sr-only z-70 rounded-md bg-surface font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh flex-col bg-canvas">
        <header className="border-b border-border sm:border-b-0">
          <div className="mx-auto flex h-12 max-w-2xl items-center gap-2 px-4">
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-md bg-accent text-xs font-bold text-on-accent"
            >
              V
            </span>
            <span className="truncate text-sm font-semibold">
              {business?.display_name ?? 'Vaani'}
            </span>
          </div>
        </header>
        <SectionNav />
        {/* Bottom padding keeps the end of the page clear of the bar on phones. */}
        <main
          id="main"
          className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-6 pb-24 sm:pb-12"
        >
          <Outlet />
        </main>
      </div>
    </CurrentUserContext>
  )
}
