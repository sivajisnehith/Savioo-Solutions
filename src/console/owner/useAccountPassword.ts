import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { api } from '../api/client.ts'
import { errorMessage, isApiError } from '../api/errors.ts'
import type { OwnerAccount } from '../api/types.ts'
import { useToast } from '../components/ui/index.ts'
import { PASSWORD_MAX, PASSWORD_MIN } from '../features/auth/auth-format.ts'
import { accountKey } from './account-query.ts'

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)

const schema = z.object({ current: z.string().max(PASSWORD_MAX), next: newPassword })

type Values = z.infer<typeof schema>

export function useAccountPassword({ account }: { readonly account: OwnerAccount }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [failure, setFailure] = useState<string | null>(null)
  // Without a password yet (Google only), the session alone may set the first one.
  const needsCurrent = account.password_set
  const form = useForm<Values>({
    resolver: zodResolver(
      needsCurrent
        ? schema.extend({ current: z.string().min(1, 'Enter your current password.') })
        : schema,
    ),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { current: '', next: '' },
  })
  const change = useMutation({
    mutationFn: (values: Values) =>
      api.post('/me/password', {
        current_password: needsCurrent ? values.current : null,
        new_password: values.next,
      }),
  })

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      await change.mutateAsync(values)
    } catch (error) {
      const fields = isApiError(error, 'VALIDATION_FAILED') ? error.fieldErrors : {}
      if (fields.current_password) {
        form.setError('current', { message: fields.current_password })
        form.setFocus('current')
      } else if (fields.new_password) {
        form.setError('next', { message: fields.new_password })
        form.setFocus('next')
      } else {
        setFailure(errorMessage(error))
      }
      return
    }
    form.reset()
    void queryClient.invalidateQueries({ queryKey: accountKey })
    toast({
      title: needsCurrent ? 'Password changed' : 'Password set',
      description: 'Your other devices are logged out.',
    })
  })
  return { failure, needsCurrent, form, change, submit }
}
