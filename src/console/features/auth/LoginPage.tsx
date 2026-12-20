import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import type { PendingLogin } from '../../api/types.ts'
import { safeNextPath } from '../../lib/safeNext.ts'
import { LoginCodeStep } from './LoginCodeStep.tsx'
import { LoginPasswordStep } from './LoginPasswordStep.tsx'
import { loginNotice, type Notice } from './login-notice.ts'

export function LoginPage() {
  const [params] = useSearchParams()
  const reason = params.get('reason')
  const initial = loginNotice(reason)
  const [pending, setPending] = useState<{ login: PendingLogin; email: string } | null>(null)
  const [notice, setNotice] = useState<Notice | null>(initial)
  const queryClient = useQueryClient()
  // Whoever logs in next must see nothing of the previous session. Done here, once the
  // old pages are gone, so nothing on screen refetches into a loop.
  useEffect(() => {
    queryClient.clear()
  }, [queryClient])

  if (pending) {
    return (
      <LoginCodeStep
        pending={pending.login}
        email={pending.email}
        next={safeNextPath(params.get('next'))}
        onRestart={(message) => {
          setPending(null)
          setNotice(message ? { tone: 'info', title: message } : null)
        }}
      />
    )
  }
  return (
    <LoginPasswordStep
      notice={notice}
      onPending={(login, email) => {
        setNotice(null)
        setPending({ login, email })
      }}
    />
  )
}
