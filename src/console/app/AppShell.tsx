// The admin shell: sidebar navigation, top bar with the user menu, and the page.
// Below 1024px the sidebar becomes a drawer opened from the top bar.
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as RadixDialog from '@radix-ui/react-dialog'
import { ChevronDown, LogOut, Menu, X } from 'lucide-react'
import type { Me } from '../api/types'
import { IconButton } from '../components/ui'
import { cx } from '../lib/cx'
import { can, roleLabel } from '../lib/permissions'
import { NAV_ITEMS } from './nav'
import { applyTheme, readTheme, type ThemeChoice } from '../lib/theme'
import { CurrentUserContext } from '../features/session/current-user'
import { useLogout } from '../features/session/session'

function Nav({ me, onNavigate }: { me: Me; onNavigate?: () => void }) {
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

/** The product mark and name, at the top of the sidebar. */
function Brand() {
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

/** The person's initials in a small circle (decorative: the name is next to it). */
function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
  return (
    <span
      aria-hidden="true"
      className="grid size-6 place-items-center rounded-full bg-selected text-xs font-semibold text-link"
    >
      {initials}
    </span>
  )
}

const MENU_ITEM =
  'flex h-8 cursor-default items-center gap-2 rounded-sm px-2 text-base outline-none select-none data-highlighted:bg-subtle'

function UserMenu({ me }: { me: Me }) {
  const logout = useLogout()
  const [theme, setTheme] = useState<ThemeChoice>(readTheme)
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="flex h-8 items-center gap-2 rounded-md px-1.5 text-sm font-medium hover:bg-subtle"
        >
          <Avatar name={me.user.display_name} />
          <span className="max-w-48 truncate">{me.user.display_name}</span>
          <ChevronDown aria-hidden="true" className="size-4 text-text-muted" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-64 rounded-lg border border-border bg-surface p-1.5 shadow-lg"
        >
          <div className="flex flex-col gap-0.5 px-2 py-1.5">
            <span className="font-medium">{me.user.display_name}</span>
            <span className="text-sm text-text-muted">{roleLabel(me.user.staff_role)}</span>
            {me.user.email && (
              <span className="truncate text-sm text-text-muted">{me.user.email}</span>
            )}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Label className="px-2 py-1 text-xs font-medium text-text-muted">
            Theme
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={theme}
            onValueChange={(value) => {
              const choice = value as ThemeChoice
              setTheme(choice)
              applyTheme(choice)
            }}
          >
            {(['system', 'light', 'dark'] as const).map((choice) => (
              <DropdownMenu.RadioItem key={choice} value={choice} className={MENU_ITEM}>
                <span
                  aria-hidden="true"
                  className={cx(
                    'size-2 rounded-full',
                    theme === choice ? 'bg-accent' : 'bg-transparent',
                  )}
                />
                {choice === 'system' ? 'Match system' : choice === 'light' ? 'Light' : 'Dark'}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            className={MENU_ITEM}
            disabled={logout.isPending}
            onSelect={() => logout.mutate()}
          >
            <LogOut aria-hidden="true" className="size-4" />
            Log out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MobileNav({ me }: { me: Me }) {
  const [open, setOpen] = useState(false)
  return (
    <RadixDialog.Root open={open} onOpenChange={setOpen}>
      <RadixDialog.Trigger asChild>
        <IconButton
          label="Open navigation"
          icon={<Menu aria-hidden="true" className="size-5" />}
          className="lg:hidden"
        />
      </RadixDialog.Trigger>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-60 bg-overlay lg:hidden" />
        <RadixDialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-60 flex w-sidebar flex-col border-r border-border bg-sidebar lg:hidden"
        >
          <div className="flex h-12 items-center justify-between px-3">
            <RadixDialog.Title asChild>
              <Brand />
            </RadixDialog.Title>
            <RadixDialog.Close asChild>
              <IconButton
                label="Close navigation"
                icon={<X aria-hidden="true" className="size-4" />}
              />
            </RadixDialog.Close>
          </div>
          <Nav me={me} onNavigate={() => setOpen(false)} />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

export function AppShell({ me }: { me: Me }) {
  return (
    <CurrentUserContext value={me}>
      <a
        href="#main"
        className="sr-only z-70 rounded-md bg-surface font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh bg-canvas">
        <aside className="sticky top-0 hidden h-dvh w-sidebar shrink-0 flex-col border-r border-border bg-sidebar lg:flex">
          <div className="flex h-12 items-center px-3">
            <Brand />
          </div>
          <Nav me={me} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 items-center justify-between gap-3 border-b border-border bg-canvas px-4 lg:justify-end lg:px-8">
            <div className="flex items-center gap-2 lg:hidden">
              <MobileNav me={me} />
              <Brand />
            </div>
            <UserMenu me={me} />
          </header>
          <main id="main" className="flex flex-1 flex-col gap-6 p-4 sm:p-6 lg:px-10 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </CurrentUserContext>
  )
}
