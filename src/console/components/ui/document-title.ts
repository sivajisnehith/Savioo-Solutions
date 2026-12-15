import { useEffect } from 'react'

export const APP_NAME = 'Vaani admin'
/** The business owners' app at /app. */
export const OWNER_APP_NAME = 'Vaani'

/** Sets the tab title: "Page · Vaani admin" (or "Page · Vaani" in the owner app). */
export function useDocumentTitle(title: string, app: string = APP_NAME): void {
  useEffect(() => {
    document.title = `${title} · ${app}`
  }, [title, app])
}
