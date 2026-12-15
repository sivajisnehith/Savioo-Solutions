import { useCallback, useRef, useState, type ReactNode } from 'react'
import * as RadixToast from '@radix-ui/react-toast'
import { CircleCheck, X } from 'lucide-react'
import { IconButton } from './Button'
import { ToastContext, type ToastMessage } from './toast-context'

const DURATION_MS = 6000
const MAX_VISIBLE = 3

type Item = ToastMessage & { id: number }

/** Success notices: polite, 6 s, paused while hovered or focused, F8 jumps to them (Radix). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const nextId = useRef(0)
  const show = useCallback((message: ToastMessage) => {
    nextId.current += 1
    const item = { ...message, id: nextId.current }
    setItems((list) => [...list.slice(-(MAX_VISIBLE - 1)), item])
  }, [])

  return (
    <RadixToast.Provider duration={DURATION_MS} label="Notification">
      <ToastContext value={show}>{children}</ToastContext>
      {items.map((item) => (
        <RadixToast.Root
          key={item.id}
          type="background"
          onOpenChange={(open) => {
            if (!open) setItems((list) => list.filter((i) => i.id !== item.id))
          }}
          className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3 shadow-md"
        >
          <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-fg" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <RadixToast.Title className="font-medium text-text">{item.title}</RadixToast.Title>
            {item.description && (
              <RadixToast.Description className="text-sm text-text-muted">
                {item.description}
              </RadixToast.Description>
            )}
          </div>
          <RadixToast.Close asChild>
            <IconButton
              size="sm"
              label="Dismiss"
              icon={<X aria-hidden="true" className="size-4" />}
            />
          </RadixToast.Close>
        </RadixToast.Root>
      ))}
      <RadixToast.Viewport className="fixed inset-x-4 bottom-4 ml-auto sm:left-auto z-70 flex w-full max-w-dialog-sm flex-col gap-2 outline-none" />
    </RadixToast.Provider>
  )
}
