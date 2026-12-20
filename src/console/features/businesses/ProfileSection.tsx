import { useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { api, ifMatch } from '../../api/client'
import { Button } from '../../components/ui'
import { can } from '../../lib/permissions'
import { useCurrentUser } from '../session/current-user'
import { useBusinessContext } from './business-context'
import { applyFieldErrors, changedOnly, useAfterSave, useBaseline } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { ProfileFields } from './ProfileFields'
import {
  PROFILE_FIELDS,
  profileBody,
  profileSchema,
  profileValues,
  type ProfileValues,
} from './profile-schema'

export function ProfileSection() {
  const { business } = useBusinessContext()
  const me = useCurrentUser()
  const after = useAfterSave(business, 'profile')
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileValues(business),
  })
  const adopt = useCallback((b: typeof business) => form.reset(profileValues(b)), [form])
  const { baseRef: base, remember } = useBaseline(business, form.formState.isDirty, adopt)
  const save = useMutation({
    mutationFn: (values: ProfileValues) =>
      api.patch(
        '/admin/businesses/{business_id}',
        changedOnly(profileBody(values), form.formState.dirtyFields),
        { path: { business_id: business.id }, headers: ifMatch(base.current) },
      ),
    onSuccess: (updated) => {
      remember(updated)
      form.reset(profileValues(updated))
      after.saved('Business details saved', updated)
    },
    onError: (error) => applyFieldErrors(form, error, PROFILE_FIELDS),
  })
  const editable = can(me, 'admin:business:write')

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) =>
        form.formState.isDirty ? save.mutate(values) : after.saved('No changes to save'),
      )}
      className="flex max-w-form flex-col gap-5"
    >
      <h2 className="text-md font-semibold">Profile</h2>
      <SaveError
        error={save.error}
        onReload={() => {
          save.reset()
          form.reset(profileValues(base.current)) // untouched again: the newest version is adopted
          after.reload()
        }}
      />
      <fieldset disabled={!editable} className="flex flex-col gap-5">
        <ProfileFields
          form={form}
          locked={business.status === 'draft' ? [] : ['legal_name', 'category']}
        />
      </fieldset>
      {editable && (
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={save.isPending}>
            {after.submitLabel}
          </Button>
        </div>
      )}
      <UnsavedChangesGuard dirty={form.formState.isDirty && !save.isPending} />
    </form>
  )
}
