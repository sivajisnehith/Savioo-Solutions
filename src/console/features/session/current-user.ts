import { createContext, useContext } from 'react'
import type { Me } from '../../api/types'

export const CurrentUserContext = createContext<Me | null>(null)

/** The logged-in staff user, inside the admin shell. */
export function useCurrentUser(): Me {
  const me = useContext(CurrentUserContext)
  if (!me) throw new Error('useCurrentUser() needs the admin shell (RequireSession)')
  return me
}
