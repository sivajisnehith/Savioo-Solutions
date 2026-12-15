import type { UseFormReturn } from 'react-hook-form'
import { Field, Input } from '../../components/ui'
import type { ProfileValues } from './profile-schema'

const LOCKED_HINT = 'Fixed once the business was submitted for review.'

export function ProfileFields({
  form,
  locked = [],
}: {
  form: UseFormReturn<ProfileValues>
  /** Fields this status no longer allows to change. */
  locked?: ReadonlyArray<keyof ProfileValues>
}) {
  const errors = form.formState.errors
  const isLocked = (name: keyof ProfileValues) => locked.includes(name)
  return (
    <>
      <Field
        label="Business name"
        hint="The name customers know; the agent says it on calls."
        error={errors.display_name?.message}
      >
        {(control) => (
          <Input {...control} {...form.register('display_name')} autoComplete="organization" />
        )}
      </Field>
      <Field
        label="Legal name"
        optional
        hint={isLocked('legal_name') ? LOCKED_HINT : 'As registered, if different.'}
        error={errors.legal_name?.message}
      >
        {(control) => (
          <Input {...control} {...form.register('legal_name')} disabled={isLocked('legal_name')} />
        )}
      </Field>
      <Field
        label="Category"
        optional
        hint={isLocked('category') ? LOCKED_HINT : 'For example: dental clinic, coaching centre.'}
        error={errors.category?.message}
      >
        {(control) => (
          <Input {...control} {...form.register('category')} disabled={isLocked('category')} />
        )}
      </Field>
      <Field label="Website" optional error={errors.website_url?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register('website_url')}
            type="url"
            inputMode="url"
            placeholder="https://example.in"
          />
        )}
      </Field>
    </>
  )
}
