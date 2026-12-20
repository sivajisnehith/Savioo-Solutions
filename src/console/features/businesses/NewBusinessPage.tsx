// Onboarding step 1: create the business as a draft, then continue with its parts.
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { api, idempotent } from '../../api/client'
import { Button, buttonClasses, PageHeader } from '../../components/ui'
import { applyFieldErrors } from './form-utils'
import { SaveError, UnsavedChangesGuard } from './forms'
import { ProfileFields } from './ProfileFields'
import {
  PROFILE_FIELDS,
  profileBody,
  profileSchema,
  profileValues,
  type ProfileValues,
} from './profile-schema'
import { businessKeys } from './queries'
import { nextSection, sectionHref } from './sections'

export function NewBusinessPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // One key for this form: a repeated click or a lost answer cannot create two.
  const [key] = useState(() => crypto.randomUUID())
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileValues(),
  })

  const create = useMutation({
    mutationFn: (values: ProfileValues) =>
      api.post('/admin/businesses', profileBody(values), { headers: idempotent(key) }),
    onSuccess: (business) => {
      queryClient.setQueryData(businessKeys.detail(business.id), business)
      void queryClient.invalidateQueries({ queryKey: businessKeys.all })
      form.reset(form.getValues()) // saved: nothing to warn about when leaving
      void navigate(sectionHref(business.id, nextSection('profile')))
    },
    onError: (error) => applyFieldErrors(form, error, PROFILE_FIELDS),
  })

  return (
    <>
      <PageHeader
        title="New business"
        description="Start with the business's details. It stays a draft until you submit it for review; you can leave and continue later."
      />
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => create.mutate(values))}
        className="flex max-w-form flex-col gap-5"
      >
        <SaveError error={create.error} onReload={() => create.reset()} />
        <ProfileFields form={form} />
        <div className="flex justify-end gap-2">
          <Link to="/businesses" className={buttonClasses('secondary')}>
            Cancel
          </Link>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create and continue
          </Button>
        </div>
      </form>
      {/* Not while saving: the save resets the form and moves on by itself. */}
      <UnsavedChangesGuard dirty={form.formState.isDirty && !create.isPending} />
    </>
  )
}
