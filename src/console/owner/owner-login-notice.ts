export type Notice = { tone: 'info' | 'success' | 'danger'; title: string }

/** Fixed texts for the messages a link may ask for: the URL cannot inject words. */
const REASONS: Record<string, Notice> = {
  expired: { tone: 'info', title: 'Your session ended. Log in again to continue.' },
  'logged-out': { tone: 'info', title: 'You have logged out.' },
}

/** What went wrong with Google (backend GoogleFailure), and what to do. */
const GOOGLE_ERRORS: Record<string, Notice> = {
  cancelled: {
    tone: 'info',
    title: 'Google sign-in was cancelled. Try again, or use your password.',
  },
  expired: { tone: 'danger', title: 'That took too long. Try "Continue with Google" again.' },
  failed: {
    tone: 'danger',
    title: 'Google sign-in did not work. Try again, or log in with your password.',
  },
  no_account: {
    tone: 'danger',
    title:
      'There is no Savioo account for that Google account. Use the Google account with the email your Savioo contact added, or log in with your password.',
  },
  unavailable: {
    tone: 'info',
    title: 'Google sign-in is not available right now. Log in with your email and password.',
  },
}

export function ownerLoginNotice(reason: string | null, googleError: string | null): Notice | null {
  if (googleError)
    return (
      (Object.hasOwn(GOOGLE_ERRORS, googleError)
        ? GOOGLE_ERRORS[googleError]
        : GOOGLE_ERRORS.failed) ?? null
    )
  return reason && Object.hasOwn(REASONS, reason) ? (REASONS[reason] ?? null) : null
}
