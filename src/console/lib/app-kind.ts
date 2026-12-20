// One build serves two apps: owners at /app, staff at /admin (plan E5). Each has its own
// login (cookie); every API request says which app sent it, so the server reads the right
// one and logging in to one app never logs the other out.
export const OWNER_BASENAME = '/app'
export const APP_HEADER = 'X-Vaani-App'

export function isOwnerPath(pathname: string): boolean {
  return pathname === OWNER_BASENAME || pathname.startsWith(`${OWNER_BASENAME}/`)
}

export function appKind(pathname: string = window.location.pathname): 'owner' | 'staff' {
  return isOwnerPath(pathname) ? 'owner' : 'staff'
}
