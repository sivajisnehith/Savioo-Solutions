import { useEffect, useState } from 'react'

/** True only once `active` has stayed true for `delayMs`. Loading skeletons use it so a
 * fast response never flashes a placeholder (admin-console-ui §5). */
export function useDelayedFlag(active: boolean, delayMs = 300): boolean {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setShown(true), delayMs)
    return () => {
      clearTimeout(timer)
      setShown(false) // the next loading period waits again
    }
  }, [active, delayMs])
  return active && shown
}
