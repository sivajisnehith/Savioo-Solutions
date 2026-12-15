// The business's own details: rules and conversions, used by "New business" and by the
// Profile part (the fields themselves are in ProfileFields.tsx).
import { z } from 'zod'
import type { Business } from '../../api/types'

export const NAME_MAX = 200
const CATEGORY_MAX = 100
const URL_MAX = 300

const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters.`)

export const profileSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, 'Enter the name customers know the business by.')
    .max(NAME_MAX, `At most ${NAME_MAX} characters.`),
  legal_name: optionalText(NAME_MAX),
  category: optionalText(CATEGORY_MAX),
  website_url: optionalText(URL_MAX).refine(
    (v) => v === '' || /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(v),
    'Enter a full address starting with https://',
  ),
})

export type ProfileValues = z.infer<typeof profileSchema>

/** API field name → form field, for errors the server finds. */
export const PROFILE_FIELDS = {
  display_name: 'display_name',
  legal_name: 'legal_name',
  category: 'category',
  website_url: 'website_url',
} as const

export function profileValues(business?: Business): ProfileValues {
  return {
    display_name: business?.display_name ?? '',
    legal_name: business?.legal_name ?? '',
    category: business?.category ?? '',
    website_url: business?.website_url ?? '',
  }
}

/** Empty optional fields are sent as null ("not set"). */
export function profileBody(values: ProfileValues) {
  return {
    display_name: values.display_name,
    legal_name: values.legal_name || null,
    category: values.category || null,
    website_url: values.website_url || null,
  }
}
