// Form helpers shared by the parts of a business (no components here; those are in
// forms.tsx).
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { isApiError } from '../../api/errors'
import type { Business } from '../../api/types'
import { useToast } from '../../components/ui'
import { businessKeys } from './queries'
import { nextSection, sectionHref, type SectionPath } from './sections'

const PROBLEMS: Record<string, string> = {
  invalid: 'Check this value.',
  required: 'Fill this in.',
  taken: 'This is already in use by someone else.',
  staff: 'This number belongs to a staff account, not a business owner.',
  locked: 'This can no longer be changed: the business was submitted for review.',
}

function fieldProblem(problem: string): string {
  const known = PROBLEMS[problem]
  if (known) return known
  return problem.charAt(0).toUpperCase() + problem.slice(1) + (problem.endsWith('.') ? '' : '.')
}

/** Puts the API's field errors on the matching fields; true if any matched. */
export function applyFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  fields: Partial<Record<string, Path<T>>>,
): boolean {
  if (!isApiError(error)) return false
  let matched = false
  for (const [apiField, problem] of Object.entries(error.fieldErrors)) {
    const field = fields[apiField]
    if (field) {
      form.setError(field, { message: fieldProblem(problem) })
      matched = true
    }
  }
  return matched
}

/** After a part is saved: in a draft, go on to the next part (the wizard); otherwise
 * stay and confirm. Also refreshes what the change affects. */
export function useAfterSave(business: Business, section: SectionPath) {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const wizard = business.status === 'draft'
  return {
    wizard,
    submitLabel: wizard ? 'Save and continue' : 'Save changes',
    /** Call with the saved business, if the save returned one. */
    saved(message: string, updated?: Business) {
      if (updated) queryClient.setQueryData(businessKeys.detail(business.id), updated)
      void queryClient.invalidateQueries({ queryKey: businessKeys.of(business.id) })
      void queryClient.invalidateQueries({ queryKey: ['businesses', 'list'] })
      if (wizard) void navigate(sectionHref(business.id, nextSection(section)))
      else toast({ title: message })
    },
    /** Fetches the business again after a stale write. */
    reload() {
      void queryClient.invalidateQueries({ queryKey: businessKeys.detail(business.id) })
    },
  }
}

/** The body's fields that the person changed, for a PATCH that sends only those. */
export function changedOnly<T extends Record<string, unknown>>(
  body: T,
  dirty: Partial<Record<keyof T, unknown>>,
): Partial<T> {
  return Object.fromEntries(
    Object.entries(body).filter(([name]) => dirty[name as keyof T]),
  ) as Partial<T>
}

/** The version a form is editing, read when saving (If-Match). While the form is
 * untouched it moves to any newer version that arrives (and resets the form to it); once
 * the person types, it stays on the version they started from, so a save after someone
 * else's is refused (STALE_WRITE) instead of overwriting it. `remember` records the
 * version a save returned, before any list has reloaded. */
export function useBaseline<T extends { updated_at: string }>(
  latest: T,
  dirty: boolean,
  adopt: (value: T) => void,
): { baseRef: RefObject<T>; remember: (saved: T) => void }
export function useBaseline<T extends { updated_at: string }>(
  latest: T | undefined,
  dirty: boolean,
  adopt: (value: T) => void,
): { baseRef: RefObject<T | undefined>; remember: (saved: T) => void }
export function useBaseline<T extends { updated_at: string }>(
  latest: T | undefined,
  dirty: boolean,
  adopt: (value: T) => void,
): { baseRef: RefObject<T | undefined>; remember: (saved: T) => void } {
  const baseRef = useRef(latest)
  useEffect(() => {
    if (!dirty && latest && (!baseRef.current || isNewer(latest, baseRef.current))) {
      baseRef.current = latest
      adopt(latest)
    }
  }, [latest, dirty, adopt])
  const remember = useCallback((saved: T) => {
    baseRef.current = saved
  }, [])
  return { baseRef, remember }
}

/** Strictly newer; a version without a time (nothing saved yet) is never newer. */
function isNewer(a: { readonly updated_at: string }, b: { readonly updated_at: string }): boolean {
  const [x, y] = [Date.parse(a.updated_at), Date.parse(b.updated_at)]
  if (Number.isNaN(x)) return false
  return Number.isNaN(y) || x > y
}
