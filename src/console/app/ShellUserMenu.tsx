import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { ChevronDown, LogOut } from 'lucide-react'
import type { Me } from '../api/types.ts'
import { cx } from '../lib/cx.ts'
import { roleLabel } from '../lib/permissions.ts'
import { applyTheme, readTheme, type ThemeChoice } from '../lib/theme.ts'
import { useLogout } from '../features/session/session.ts'

function Avatar({ name }: { readonly name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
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

export function UserMenu({ me }: { readonly me: Me }) {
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
