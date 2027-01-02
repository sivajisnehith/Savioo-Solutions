// The owner app's frame. On a computer the sections are a menu at the side; below 1024px
// they are a bar at the bottom, within reach of a thumb. One <nav> serves both, so
// assistive tech meets it once.
import { NavLink, Outlet } from 'react-router'
import {
  AudioLines,
  CircleUser,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Phone,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { Me } from '../api/types'
import { CurrentUserContext } from '../features/session/current-user'
import { cx } from '../lib/cx'
import { activeBusiness } from './owner-session'

type Section = { to: string; label: string; icon: LucideIcon; end?: boolean }

const OWNER_SECTIONS: readonly Section[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/history', label: 'Calls', icon: Phone },
  { to: '/lists', label: 'Lists', icon: ListChecks },
  { to: '/teach', label: 'Teach', icon: GraduationCap },
  { to: '/voice', label: 'Voice', icon: AudioLines },
  { to: '/usage', label: 'Usage', icon: Wallet },
  { to: '/account', label: 'Account', icon: CircleUser },
]

function SectionNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface lg:static lg:z-auto lg:border-t-0 lg:bg-transparent lg:p-2"
    >
      <ul className="mx-auto flex max-w-2xl lg:max-w-none lg:flex-col lg:gap-1">
        {OWNER_SECTIONS.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1 lg:flex-none">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-100',
                  'lg:min-h-9 lg:flex-row lg:justify-start lg:gap-2.5 lg:rounded-md lg:px-2.5 lg:text-base',
                  isActive
                    ? 'text-link lg:bg-selected lg:text-text'
                    : 'text-text-muted hover:text-text lg:hover:bg-subtle',
                )
              }
            >
              <Icon aria-hidden="true" className="size-5 lg:size-4" />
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
      <div className="flex min-h-dvh flex-col bg-canvas lg:flex-row">
        <div className="shrink-0 border-b border-border bg-sidebar lg:sticky lg:top-0 lg:h-dvh lg:w-sidebar lg:border-r lg:border-b-0">
          <header className="flex h-14 items-center gap-2.5 px-4">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-md bg-accent text-sm font-bold text-on-accent"
            >
              V
            </span>
            <span className="truncate font-semibold">{business?.display_name ?? 'Vaani'}</span>
          </header>
          <SectionNav />
        </div>
        {/* Bottom padding keeps the end of the page clear of the bar on phones. */}
        <main id="main" className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <Outlet />
          </div>
        </main>
      </div>
    </CurrentUserContext>
  )
}
