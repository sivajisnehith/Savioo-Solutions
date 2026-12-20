export type Notice = {
  readonly tone: 'info' | 'success' | 'danger'
  readonly title: string
}

/** Only approved messages may be selected by the URL. */
export function loginNotice(reason: string | null): Notice | null {
  switch (reason) {
    case 'expired':
      return { tone: 'info', title: 'Your session ended. Log in again to continue.' }
    case 'logged-out':
      return { tone: 'info', title: 'You have logged out.' }
    case 'setup-done':
      return { tone: 'success', title: 'Your account is ready. Log in.' }
    case 'password-reset':
      return {
        tone: 'success',
        title: 'Your password is changed. Log in with it and a code from your authenticator app.',
      }
    default:
      return null
  }
}
