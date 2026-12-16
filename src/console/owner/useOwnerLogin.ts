import { ownerLoginNotice, type Notice } from './owner-login-notice.ts'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { api } from '../api/client.ts'
import { errorMessage, isApiError } from '../api/errors.ts'
import { useStartSession } from '../features/session/session.ts'
import { safeNextPath } from '../lib/safeNext.ts'

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

type Values = z.infer<typeof schema>

export function useOwnerLogin() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const startSession = useStartSession()
  const queryClient = useQueryClient()
  const reason = params.get('reason')
  const googleError = params.get('google_error')
  const initial = ownerLoginNotice(reason, googleError)
  const [failure, setFailure] = useState<Notice | null>(null)

  // Whoever logs in next must see nothing of the previous session.
  useEffect(() => {
    queryClient.clear()
  }, [queryClient])

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const typedEmail = useWatch({ control: form.control, name: 'email' })
  const login = useMutation({
    mutationFn: (values: Values) => api.post('/auth/owner/login', values),
  })

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      startSession(await login.mutateAsync(values))
      await navigate(safeNextPath(params.get('next')), { replace: true })
    } catch (error) {
      form.resetField('password')
      if (isApiError(error, 'VALIDATION_FAILED')) {
        for (const [name, message] of Object.entries(error.fieldErrors)) {
          if (name === 'email' || name === 'password') form.setError(name, { message })
        }
      }
      setFailure({ tone: 'danger', title: errorMessage(error) })
      form.setFocus('password')
    }
  })

  const shown = failure ?? initial
  return { form, typedEmail, login, submit, shown }
}
