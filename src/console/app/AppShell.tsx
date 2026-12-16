import { Outlet } from 'react-router'
import type { Me } from '../api/types.ts'
import { CurrentUserContext } from '../features/session/current-user.ts'
import { Nav, Brand } from './ShellNavigation.tsx'
import { UserMenu } from './ShellUserMenu.tsx'
import { MobileNav } from './ShellMobileNav.tsx'

export function AppShell({ me }: { readonly me: Me }) {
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
