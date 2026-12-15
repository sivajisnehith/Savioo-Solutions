// Where to go after login. `next` comes from the URL, so anyone can craft it: accept only
// a path inside this app, never another site ("//evil.example", "https://...", "/\\x").
export const HOME_PATH = '/'

export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return HOME_PATH
  }
  // Resolve against a dummy origin: anything that escapes it is not a local path.
  const url = new URL(next, 'https://app.invalid')
  if (url.origin !== 'https://app.invalid') return HOME_PATH
  if (['/login', '/setup', '/forgot'].includes(url.pathname)) return HOME_PATH
  return url.pathname + url.search + url.hash
}
