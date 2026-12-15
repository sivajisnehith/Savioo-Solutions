import { createContext, use } from 'react'

export type ToastMessage = { title: string; description?: string }

export const ToastContext = createContext<((message: ToastMessage) => void) | null>(null)

/** Confirms that an action which stays on the page worked ("Business saved"). Never use
 * it for errors: those stay inline where they happened. */
export function useToast(): (message: ToastMessage) => void {
  const show = use(ToastContext)
  if (!show) throw new Error('useToast() needs <ToastProvider> above it')
  return show
}
