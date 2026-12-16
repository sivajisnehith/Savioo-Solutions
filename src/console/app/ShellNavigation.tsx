import { NavLink } from 'react-router'
import type { Me } from '../api/types.ts'
import { cx } from '../lib/cx.ts'
import { can } from '../lib/permissions.ts'
import { NAV_ITEMS } from './nav.ts'

export function Nav({ me, onNavigate }: { readonly me: Me; readonly onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-px px-2 py-2">
      {NAV_ITEMS.filter((item) => can(me, item.permission)).map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex h-8 items-center gap-2.5 rounded-md px-2 text-sm font-medium transition-colors duration-100',
              isActive
                ? 'bg-selected text-text'
                : 'text-text-muted hover:bg-subtle hover:text-text',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                aria-hidden="true"
                className={cx('size-4 shrink-0', isActive ? 'text-accent' : 'text-text-faint')}
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export function Brand() {
  return (
    <span className="flex items-center gap-2 px-1 text-sm font-semibold">
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-md bg-accent text-xs font-bold text-on-accent shadow-raised"
      >
        V
      </span>
      Vaani <span className="font-normal text-text-faint">admin</span>
    </span>
  )
}
