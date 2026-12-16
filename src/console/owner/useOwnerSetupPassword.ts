import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { z } from 'zod'
import { api } from '../api/client.ts'
import { errorMessage, isApiError } from '../api/errors.ts'
import type { OwnerSetupInfo } from '../api/types.ts'
import { PASSWORD_MAX, PASSWORD_MIN } from '../features/auth/auth-format.ts'
import { useStartSession } from '../features/session/session.ts'

const schema = z.object({
  password: z
    .string()
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
})

type Values = z.infer<typeof schema>

export function useOwnerSetupPassword({
  token,
}: {
  readonly token: string
  readonly who: OwnerSetupInfo
}) {
  const navigate = useNavigate()
  const startSession = useStartSession()
  const [failure, setFailure] = useState<string | null>(null)
  const [dead, setDead] = useState(false)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { password: '' },
  })
  const value = useWatch({ control: form.control, name: 'password' })
  const complete = useMutation({
    mutationFn: (values: Values) =>
      api.post('/auth/owner/setup/complete', { token, password: values.password }),
  })
  useEffect(() => {
    form.setFocus('password')
  }, [form])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      startSession(await complete.mutateAsync(values))
      await navigate('/', { replace: true })
    } catch (error) {
      if (isApiError(error, 'NOT_FOUND')) {
        setDead(true)
        return
      }
      const fieldError = isApiError(error, 'VALIDATION_FAILED')
        ? error.fieldErrors.password
        : undefined
      if (fieldError) form.setError('password', { message: fieldError })
      else setFailure(errorMessage(error))
      form.setFocus('password')
    }
  })
  return { failure, dead, form, value, complete, submit }
}
