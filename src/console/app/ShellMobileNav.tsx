import { useState } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import { Menu, X } from 'lucide-react'
import type { Me } from '../api/types.ts'
import { IconButton } from '../components/ui/index.ts'
import { Nav, Brand } from './ShellNavigation.tsx'

export function MobileNav({ me }: { readonly me: Me }) {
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
