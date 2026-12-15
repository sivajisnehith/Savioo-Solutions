// What happens when a request finds the session gone (cookie expired, logged out in
// another tab): back to login with a message, then back to this page after logging in.
// Used by the app and by the tests, so the tests check this exact behaviour.

type RouterLike = {
  state: { location: { pathname: string; search: string } }
  navigate: (to: string, options: { replace: boolean }) => unknown
}

// The owner app (/app) adds /forgot; both apps' paths are relative to their basename.
const PUBLIC_PATHS = ['/login', '/setup', '/forgot']

export function redirectToLogin(router: RouterLike): void {
  const { pathname, search } = router.state.location
  // Already on a public page: nothing to protect, and navigating again would loop.
  if (PUBLIC_PATHS.includes(pathname)) return
  void router.navigate(`/login?reason=expired&next=${encodeURIComponent(pathname + search)}`, {
    replace: true,
  })
}
